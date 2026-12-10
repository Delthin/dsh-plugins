"""Project native DSH headless events into Harbor ATIF without replacing JSONL."""
from harbor.models.trajectories.trajectory import Trajectory


def step_usage(usage):
    def count(key):
        value = usage.get(key)
        return value if type(value) is int and value >= 0 else None
    uncached, output, total = (count(key) for key in ('inputTokens', 'outputTokens', 'totalTokens'))
    read, write = count('cacheReadTokens'), count('cacheWriteTokens')
    prompt = total - output if total is not None and output is not None and total >= output else None
    if prompt is None and all(value is not None for value in (uncached, read, write)):
        prompt = uncached + read + write
    if read is None and prompt is not None and uncached is not None:
        if prompt == uncached:
            read = 0
        elif write is not None and prompt >= uncached + write:
            read = prompt - uncached - write
    return {'n_input_tokens': prompt, 'n_output_tokens': output, 'n_cache_tokens': read}


def usage_totals(events):
    steps = [event for event in events if event.get('type') == 'status' and event.get('phase') == 'step_end']
    pending = False
    for event in events:
        if event.get('type') == 'status' and event.get('phase') in ('step_start', 'step_end'):
            pending = event['phase'] == 'step_start'
    if any(event.get('type') == 'status' and event.get('truncated') and not event.get('phase') for event in events):
        pending = True
    values = [step_usage(step.get('usage') or {}) for step in steps]
    return {field: sum(value[field] for value in values) if not pending and values and all(value[field] is not None for value in values) else None
            for field in ('n_input_tokens', 'n_output_tokens', 'n_cache_tokens')}


def to_atif(instruction, events, model, version):
    steps = [{"step_id": 1, "source": "user", "message": instruction}]
    current = None
    calls = {}
    session = None
    final = None
    unmapped = []
    truncated = []
    for event in events:
        if event.get('truncated'):
            truncated.append(event)
        kind = event.get("type")
        phase = event.get("phase")
        if kind == "session":
            session = event.get("sessionId")
        elif kind == "final":
            final = event
        elif kind == "status" and phase == "step_start":
            current = {"step_id": len(steps) + 1, "source": "agent", "message": "",
                       "extra": {"dsh_turn": event.get("turn"), "dsh_step": event.get("step")}}
            steps.append(current)
        elif kind in ("text", "thinking", "tool_call", "tool_result") or (kind == "status" and phase == "step_end"):
            if kind == 'tool_result' and event.get('callId') not in calls:
                unmapped.append(event)
                continue
            if kind != 'tool_result' and current is None:
                unmapped.append(event)
                continue
            if kind in ('text', 'thinking') and not isinstance(event.get('text'), str):
                unmapped.append(event)
                continue
            if kind == 'tool_call' and (not event.get('callId') or not event.get('tool') or not isinstance(event.get('input'), dict)):
                unmapped.append(event)
                continue
            if kind == "text":
                current["message"] += event["text"]
            elif kind == "thinking":
                current["reasoning_content"] = current.get("reasoning_content", "") + event["text"]
            elif kind == "tool_call":
                call = {"tool_call_id": event["callId"], "function_name": event["tool"], "arguments": event["input"]}
                current.setdefault("tool_calls", []).append(call)
                calls[event["callId"]] = current
            elif kind == "tool_result":
                owner = calls.get(event["callId"])
                observation = {"source_call_id": event["callId"], "content": event.get("result"),
                               "extra": {"status": event.get("status")}}
                if "error" in event:
                    observation["extra"]["error"] = event["error"]
                owner.setdefault("observation", {"results": []})["results"].append(observation)
            else:
                usage = step_usage(event.get('usage') or {})
                metrics = {target: usage[source] for source, target in
                           [('n_input_tokens', 'prompt_tokens'), ('n_output_tokens', 'completion_tokens'), ('n_cache_tokens', 'cached_tokens')]
                           if usage[source] is not None}
                if metrics:
                    current["metrics"] = metrics
                current = None
    totals = usage_totals(events)
    final_metrics = {target: totals[source] for source, target in
                     [("n_input_tokens", "total_prompt_tokens"), ("n_output_tokens", "total_completion_tokens"), ("n_cache_tokens", "total_cached_tokens")]
                     if totals[source] is not None}
    final_metrics["total_steps"] = len(steps)
    return Trajectory.model_validate({
        "schema_version": "ATIF-v1.8", "session_id": session,
        "agent": {"name": "dsh", "version": version, "model_name": model},
        "steps": steps, "final_metrics": final_metrics,
        "notes": "Projected from DSH headless JSONL; text and tool results retain the headless output bounds. Full final answer is preserved in extra.dsh_final. Unreported timestamps, costs and token IDs are omitted.",
        "extra": {"source_format": "dsh-headless-jsonl", "usage_semantics": "prompt-includes-cache", "dsh_final": final, "unmapped_events": unmapped, "truncated_events": truncated},
    })
