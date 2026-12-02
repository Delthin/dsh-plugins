"""Run with the Harbor environment's Python; no credentials or model requests."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'adapter'))
from dsh_playground import DshAgent, usage_totals

route = dict(provider='openai-compatible', endpoint='https://example.com/v1', context_window=32768, max_tokens=8192)
DshAgent.preflight(kwargs=route, env={'DSH_PLAYGROUND_API_KEY': 'test-only'})
agent = DshAgent(logs_dir=Path('.'), model_name='org/model', skip_model_parsing=True, **route)
assert agent.base_url == route['endpoint'] and agent.model_name == 'org/model'
step = {'type': 'status', 'phase': 'step_end', 'usage': {'inputTokens': 10, 'outputTokens': 3}}
assert usage_totals([step, step]) == {'n_input_tokens': 20, 'n_output_tokens': 6, 'n_cache_tokens': None}
assert all(value is None for value in usage_totals([step, {'type': 'status', 'phase': 'step_end'}]).values())
assert all(value is None for value in usage_totals([]).values())

import asyncio
import json
import os
import tempfile
from types import SimpleNamespace
from unittest.mock import patch
from harbor.models.agent.context import AgentContext
from harbor.models.trajectories.trajectory import Trajectory
from dsh_trajectory import to_atif

events = [
    {"type": "session", "sessionId": "test-session"},
    {"type": "status", "phase": "step_start", "turn": 1, "step": 1},
    {"type": "thinking", "text": "Inspect the input."},
    {"type": "text", "text": "Reading the fixture."},
    {"type": "tool_call", "callId": "read-1", "tool": "read", "input": {"path": "input.csv"}},
    {"type": "tool_call", "callId": "read-2", "tool": "read", "input": {"path": "missing.csv"}},
    {"type": "tool_result", "callId": "read-2", "status": "error", "result": "Missing file"},
    {"type": "tool_result", "callId": "read-1", "status": "completed", "result": "amount,customer"},
    step,
    {"type": "status", "phase": "step_start", "turn": 1, "step": 2},
    {"type": "text", "text": "Done."},
    step,
    {"type": "final", "sessionId": "test-session", "reason": {"kind": "completed"}, "text": "Done."},
]
trajectory = to_atif("Read the data", events, "org/model", agent.version())
assert len(trajectory.steps) == 3
assert trajectory.steps[1].observation.results[0].source_call_id == "read-2"
assert trajectory.steps[1].tool_calls[0].arguments == {"path": "input.csv"}
assert trajectory.final_metrics.total_prompt_tokens == 20
assert trajectory.final_metrics.total_cost_usd is None
assert trajectory.steps[1].timestamp is None
assert all(value is None for value in usage_totals(events[:-3]).values())
bounded = events[:2] + [{"type": "tool_call", "truncated": True}, step]
assert to_atif("Read", bounded, "org/model", agent.version()).extra["unmapped_events"] == [bounded[2]]

class TestEnvironment:
    def __init__(self, records, failure=None):
        self.records = records
        self.failure = failure

    async def upload_file(self, **kwargs):
        pass

    async def exec(self, **kwargs):
        if self.failure:
            raise self.failure
        return SimpleNamespace(return_code=0)

    def is_path_mounted(self, *args):
        return False

    async def download_file(self, source_path, target_path):
        if self.failure:
            raise FileNotFoundError(source_path)
        target_path.write_text(chr(10).join(json.dumps(event) for event in self.records) if source_path.endswith("dsh.jsonl") else "")

async def check_execution_boundary():
    secret = 'test-credential-with"quote'
    with tempfile.TemporaryDirectory(prefix="playground-adapter-") as temporary, patch.dict(os.environ, {"DSH_PLAYGROUND_API_KEY": secret}):
        root = Path(temporary)
        runner = DshAgent(logs_dir=root, model_name="org/model", skip_model_parsing=True, **route)
        context = AgentContext()
        sensitive = [dict(event, text=secret) if event.get("type") == "text" else event for event in events]
        await runner.run("Read data", TestEnvironment(sensitive), context)
        exported = Trajectory.model_validate_json((root / "trajectory.json").read_text())
        assert secret not in json.dumps(exported.model_dump(), ensure_ascii=False)
        assert all(secret not in str(json.loads(line)) for line in (root / "dsh.jsonl").read_text().splitlines())
        assert context.n_input_tokens == 20 and context.cost_usd is None
        timeout = TimeoutError("Agent execution exceeded the limit")
        try:
            await runner.run("Read data", TestEnvironment([], timeout), context)
        except TimeoutError as error:
            assert error is timeout
        else:
            raise AssertionError("Log collection replaced or hid the execution timeout")
        assert len(context.metadata["log_collection_errors"]) == 2

asyncio.run(check_execution_boundary())
print("Native route, ATIF, partial usage, credential scrubbing and timeout-preservation checks passed; no model called.")
