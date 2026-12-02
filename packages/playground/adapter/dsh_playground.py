"""Harbor adapter: DSH runs inside the task container, never on the host."""
import json
import os
import tempfile
from urllib.parse import urlparse
from pathlib import Path, PurePosixPath

from harbor.agents.base import BaseAgent
from harbor.agents.capabilities import AgentCapabilities
from dsh_trajectory import to_atif, usage_totals

DSH_VERSION = "0.2.3-alpha.2"


def redact_event(value, secret):
    if isinstance(value, str):
        return value.replace(secret, "[REDACTED]")
    if isinstance(value, list):
        return [redact_event(item, secret) for item in value]
    if isinstance(value, dict):
        return {key.replace(secret, "[REDACTED]"): redact_event(item, secret) for key, item in value.items()}
    return value


class DshAgent(BaseAgent):
    capabilities = AgentCapabilities(atif=True)

    def __init__(self, *args, timeout_sec=900, provider='deepseek-official', endpoint='', context_window=32768, max_tokens=8192, **kwargs):
        super().__init__(*args, **kwargs)
        self.provider = provider
        self.base_url = endpoint
        self.context_window = int(context_window)
        self.max_tokens = int(max_tokens)
        if provider not in ('deepseek-official', 'openai-compatible'):
            raise ValueError('Unsupported provider route')
        if provider == 'openai-compatible':
            url = urlparse(endpoint)
            if url.scheme != 'https' or not url.hostname or url.username or url.password or url.query or url.fragment:
                raise ValueError('Expected a credential-free HTTPS API URL')
        if not 256 <= self.max_tokens <= self.context_window <= 2000000:
            raise ValueError('Invalid context or output token limit')
        self.timeout_sec = float(timeout_sec)
        if not 30 <= self.timeout_sec <= 900:
            raise ValueError("DSH timeout must be between 30 and 900 seconds")

    @staticmethod
    def name():
        return "dsh-playground"

    def version(self):
        return DSH_VERSION

    @classmethod
    def preflight(cls, kwargs=None, env=None):
        super().preflight(kwargs, env)
        if not (os.environ if env is None else env).get("DSH_PLAYGROUND_API_KEY"):
            raise ValueError("Host DSH_PLAYGROUND_API_KEY is not configured")

    async def setup(self, environment):
        # Only the ephemeral agent container is modified. No task, host profile,
        # verifier image, or host credential store is mounted into this process.
        result = await environment.exec(command="""set -eu
apt-get update >/dev/null
apt-get install -y --no-install-recommends ca-certificates curl xz-utils git >/dev/null
case "$(uname -m)" in x86_64) arch=x64;; aarch64) arch=arm64;; *) exit 64;; esac
curl --fail --location --silent --show-error "https://nodejs.org/dist/v24.11.1/node-v24.11.1-linux-$arch.tar.xz" -o /tmp/dsh-node.tar.xz
mkdir -p /opt/dsh-node
tar -xJf /tmp/dsh-node.tar.xz -C /opt/dsh-node --strip-components=1
export PATH=/opt/dsh-node/bin:$PATH
npm install --global @deepseek-ai/dsh@0.2.3-alpha.2 --no-audit --no-fund
mkdir -p /opt/dsh-playground /logs/agent
""", user="root", timeout_sec=600)
        self.logs_dir.mkdir(parents=True, exist_ok=True)
        (self.logs_dir / "setup.log").write_text((result.stdout or "") + (result.stderr or ""))
        if result.return_code != 0:
            raise RuntimeError(f"DSH installation failed with exit {result.return_code}; see setup.log")

    async def run(self, instruction, environment, context):
        key = os.environ.get("DSH_PLAYGROUND_API_KEY")
        if not key:
            raise ValueError("Host DSH_PLAYGROUND_API_KEY is not configured")
        # The patch contains a model selection, never credentials. DSH reads the
        # selected provider key only from this one process's environment.
        route = 'deepseek-official' if self.provider == 'deepseek-official' else 'playground-route'
        patch = [{'id': 'agent-default-model', 'config': {'provider': route, 'model': self.model_name}},
                 {'id': 'tool-subagent', 'disabled': True},
                 {'id': 'tool-subagent-fork', 'disabled': True},
                 {'id': 'session-title-llm', 'disabled': True}]
        if self.provider == 'openai-compatible':
            patch.append({'id': 'llm-pi-ai', 'config': {'providers': {route: {
                'api': 'openai-completions', 'baseURL': self.base_url,
                'apiKeyEnv': 'DSH_PLAYGROUND_API_KEY',
                'models': [{'id': self.model_name, 'contextWindow': self.context_window, 'maxTokens': self.max_tokens}],
                'retryPolicy': {'mode': 'normal', 'maxRetries': 0},
            }}}})
        with tempfile.TemporaryDirectory(prefix="dsh-playground-") as folder:
            source = Path(folder)
            (source / "instruction.md").write_text(instruction)
            (source / "run.patch.json").write_text(json.dumps(patch))
            for name in ["instruction.md", "run.patch.json"]:
                await environment.upload_file(source_path=source / name, target_path=f"/opt/dsh-playground/{name}")
        command = "PATH=/opt/dsh-node/bin:$PATH dsh headless --patch /opt/dsh-playground/run.patch.json --permission-mode danger-full-access --approval-policy never --json - < /opt/dsh-playground/instruction.md > /logs/agent/dsh.jsonl 2> /logs/agent/dsh.stderr.log"
        try:
            result = await environment.exec(command=command, timeout_sec=self.timeout_sec, env={"DEEPSEEK_API_KEY" if self.provider == "deepseek-official" else "DSH_PLAYGROUND_API_KEY": key, "DSH_HOME": "/opt/dsh-playground/home", "DSH_TELEMETRY_DISABLED": "1"})
        except BaseException:
            try:
                await self.collect_outputs(environment, context, instruction, key)
            except Exception as error:
                context.metadata = {**(context.metadata or {}), 'collection_error': type(error).__name__}
            raise
        events = await self.collect_outputs(environment, context, instruction, key)
        final = next((event for event in reversed(events) if event.get('type') == 'final'), None)
        if result.return_code != 0 or not final or (final.get('reason') or {}).get('kind') != 'completed':
            raise RuntimeError('DSH did not complete its turn; see dsh.jsonl and dsh.stderr.log')

    async def collect_outputs(self, environment, context, instruction, key):
        context.metadata = {'dsh_version': DSH_VERSION, 'provider': self.provider, 'base_url': self.base_url, 'model': self.model_name}
        self.logs_dir.mkdir(parents=True, exist_ok=True)
        errors = []
        events = []
        malformed = 0
        for name in ('dsh.jsonl', 'dsh.stderr.log'):
            log = self.logs_dir / name
            remote = PurePosixPath('/logs/agent') / name
            try:
                if not environment.is_path_mounted(remote, log):
                    await environment.download_file(source_path=str(remote), target_path=log)
                text = log.read_text(errors='replace')
            except Exception as error:
                errors.append(f'{name}: {type(error).__name__}')
                continue
            if name == 'dsh.jsonl':
                sanitized = []
                for line in text.splitlines():
                    if not line.strip():
                        continue
                    try:
                        event = json.loads(line)
                        if not isinstance(event, dict):
                            raise ValueError('Expected an event object')
                        event = redact_event(event, key)
                        events.append(event)
                        sanitized.append(json.dumps(event, ensure_ascii=False))
                    except ValueError:
                        malformed += 1
                        sanitized.append(line.replace(key, '[REDACTED]').replace(json.dumps(key)[1:-1], '[REDACTED]'))
                log.write_text(chr(10).join(sanitized) + chr(10))
            else:
                log.write_text(text.replace(key, '[REDACTED]'))
        if errors:
            context.metadata['log_collection_errors'] = errors
        if malformed:
            context.metadata['malformed_event_lines'] = malformed
        for field, value in usage_totals(events).items():
            setattr(context, field, None if malformed else value)
        session = next((event.get('sessionId') for event in events if event.get('type') == 'session'), None)
        context.metadata['dsh_session_id'] = session
        if events and not malformed:
            trajectory = to_atif(instruction.replace(key, '[REDACTED]'), events, self.model_name, DSH_VERSION)
            (self.logs_dir / 'trajectory.json').write_text(trajectory.model_dump_json(indent=2, exclude_none=True))
        return events
