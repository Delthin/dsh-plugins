"""Harbor adapter: DSH runs inside the task container, never on the host."""
import asyncio
import json
import os
import tempfile
from urllib.parse import urlparse
from pathlib import Path, PurePosixPath

from harbor.agents.base import BaseAgent
from harbor.agents.capabilities import AgentCapabilities
from dsh_trajectory import to_atif, usage_totals

DSH_VERSION = "0.2.3-alpha.2"
NODE_VERSION = "24.22.3"

# Only this fixed recipe goes to BuildKit, never the task, logs or DSH_HOME.
RUNNER_IMAGE = f"""FROM node:{NODE_VERSION}-bookworm-slim AS runner
RUN npm install --global @deepseek-ai/dsh@{DSH_VERSION} --no-audit --no-fund
RUN tar -C /usr/local -czf /runner.tar.gz bin/node bin/npm bin/npx bin/dsh lib/node_modules
FROM scratch
COPY --from=runner /runner.tar.gz /
"""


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

    def __init__(self, *args, timeout_sec=900, provider='deepseek-official', endpoint='', context_window=32768, max_tokens=8192, relay_url=None, model_info=None, host_provider=None, **kwargs):
        super().__init__(*args, **kwargs)
        self.provider = provider
        self.relay_url = relay_url
        self.model_info = model_info
        self.host_provider = host_provider
        self.base_url = endpoint
        self.context_window = int(context_window)
        self.max_tokens = int(max_tokens)
        if provider not in ('deepseek-official', 'openai-compatible', 'host'):
            raise ValueError('Unsupported provider route')
        if provider == 'openai-compatible':
            url = urlparse(endpoint)
            if url.scheme != 'https' or not url.hostname or url.username or url.password or url.query or url.fragment:
                raise ValueError('Expected a credential-free HTTPS API URL')
        if not 256 <= self.max_tokens <= self.context_window <= 2000000:
            raise ValueError('Invalid context or output token limit')
        if provider == 'host':
            url = urlparse(relay_url or '')
            if url.scheme != 'http' or url.hostname != 'host.docker.internal' or not url.port or url.path != '/stream' or url.username or url.password or url.query or url.fragment:
                raise ValueError('Missing run-scoped native model relay')
            if not isinstance(model_info, dict) or model_info.get('id') != self.model_name or model_info.get('provider') != host_provider:
                raise ValueError('Native relay metadata must identify the selected model')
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
        name = 'DSH_PLAYGROUND_RELAY_TOKEN' if (kwargs or {}).get('provider') == 'host' else 'DSH_PLAYGROUND_API_KEY'
        if not (env or {}).get(name, os.environ.get(name)):
            raise ValueError('Host ' + name + ' is not configured')

    async def setup(self, environment):
        self.logs_dir.mkdir(parents=True, exist_ok=True)
        with (self.logs_dir / "setup.log").open("w", buffering=1) as log:
            def progress(message):
                print(message, file=log)
                print(f"[DSH setup] {message}", flush=True)

            async def execute(command):
                result = await environment.exec(command=command, user="root", timeout_sec=600)
                if result.return_code != 0:
                    progress((result.stdout or "") + (result.stderr or ""))
                    raise RuntimeError(f"DSH setup failed with exit {result.return_code}; see setup.log")
                return (result.stdout or "").strip()

            progress("Preparing the task container")
            machine = await execute("uname -m")
            arch = {"x86_64": "amd64", "aarch64": "arm64"}.get(machine)
            if not arch:
                raise RuntimeError(f"Unsupported DSH task architecture: {machine}")
            with tempfile.TemporaryDirectory(prefix="playground-runner-") as folder:
                progress(f"Building or reusing DSH {DSH_VERSION}, Node {NODE_VERSION} (linux/{arch})")
                build = await asyncio.create_subprocess_exec(
                    "docker", "build", "--platform", f"linux/{arch}", "--progress=plain",
                    "--output=type=local,dest=.", "-", cwd=folder,
                    env={k: os.environ[k] for k in ("PATH", "HOME", "DOCKER_HOST", "DOCKER_CONTEXT", "DOCKER_CONFIG") if k in os.environ},
                    stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT,
                )
                try:
                    build.stdin.write(RUNNER_IMAGE.encode())
                    build.stdin.close()
                    async for line in build.stdout:
                        if line.strip():
                            progress(line.decode(errors="replace").rstrip())
                    if await build.wait():
                        raise RuntimeError("DSH runtime build failed; see setup.log")
                finally:
                    if build.returncode is None:
                        build.terminate()
                        await build.communicate()
                progress("Transferring the runtime to the task container")
                await environment.upload_file(source_path=Path(folder) / "runner.tar.gz", target_path="/tmp/playground-runner.tar.gz")
            progress("Installing the runtime and task dependencies")
            await execute("""set -eu
if ! command -v git >/dev/null || ! command -v curl >/dev/null || ! test -s /etc/ssl/certs/ca-certificates.crt; then
    apt-get update >/dev/null
    apt-get install -y --no-install-recommends ca-certificates curl git >/dev/null
fi
mkdir -p /opt/dsh-node /opt/dsh-playground /logs/agent
tar -xzf /tmp/playground-runner.tar.gz -C /opt/dsh-node
rm /tmp/playground-runner.tar.gz
PATH=/opt/dsh-node/bin:$PATH dsh --version
""")
            progress("DSH runtime ready")

    async def run(self, instruction, environment, context):
        credential = 'DSH_PLAYGROUND_RELAY_TOKEN' if self.provider == 'host' else 'DSH_PLAYGROUND_API_KEY'
        key = self._extra_env.get(credential, os.environ.get(credential))
        if not key:
            raise ValueError('Host ' + credential + ' is not configured')
        # Host routes receive only a run-scoped relay token; native provider
        # credentials and gateway authorization remain in the host service.
        route = self.host_provider if self.provider == 'host' else ('deepseek-official' if self.provider == 'deepseek-official' else 'playground-route')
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
        if self.provider == 'host':
            # The relay must be the only adapter for the selected route in headless.
            builtin = {'deepseek-official': 'llm-deepseek', 'deepseek-account': 'llm-deepseek-account'}.get(route)
            if builtin:
                patch.append({'id': builtin, 'disabled': True})
            patch.append({'insert': [{'id': 'playground-native-model', 'name': 'file:///opt/dsh-playground/native-model.mjs',
                                     'config': {'provider': route, 'url': self.relay_url, 'modelInfo': self.model_info}}]})
            await environment.upload_file(source_path=Path(__file__).with_name('native-model.mjs'), target_path='/opt/dsh-playground/native-model.mjs')
        with tempfile.TemporaryDirectory(prefix="dsh-playground-") as folder:
            source = Path(folder)
            (source / "instruction.md").write_text(instruction)
            (source / "run.patch.json").write_text(json.dumps(patch))
            for name in ["instruction.md", "run.patch.json"]:
                await environment.upload_file(source_path=source / name, target_path=f"/opt/dsh-playground/{name}")
        command = "PATH=/opt/dsh-node/bin:$PATH dsh headless --patch /opt/dsh-playground/run.patch.json --permission-mode danger-full-access --approval-policy never --json - < /opt/dsh-playground/instruction.md > /logs/agent/dsh.jsonl 2> /logs/agent/dsh.stderr.log"
        try:
            result = await environment.exec(command=command, timeout_sec=self.timeout_sec, env={"DEEPSEEK_API_KEY" if self.provider == "deepseek-official" else credential: key, "DSH_HOME": "/opt/dsh-playground/home", "DSH_TELEMETRY_DISABLED": "1"})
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
        context.metadata = {'dsh_version': DSH_VERSION, 'provider': self.host_provider or self.provider, 'transport': 'native-llm' if self.provider == 'host' else 'direct-api', 'base_url': self.base_url, 'model': self.model_name}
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
