"""Project native DSH headless events into Harbor ATIF without replacing JSONL."""
from harbor.models.trajectories.trajectory import Trajectory


def usage_totals(events):
    steps = [event for event in events if event.get("type") == "status" and event.get("phase") == "step_end"]
    pending = False
    for event in events:
        if event.get("type") == "status" and event.get("phase") in ("step_start", "step_end"):
            pending = event["phase"] == "step_start"
    if any(event.get('type') == 'status' and event.get('truncated') and not event.get('phase') for event in events):
        pending = True
    totals = {}
    for field, source in [("n_input_tokens", "inputTokens"), ("n_output_tokens", "outputTokens"), ("n_cache_tokens", "cacheReadTokens")]:
        values = [(step.get("usage") or {}).get(source) for step in steps]
        totals[field] = sum(values) if not pending and values and all(type(value) is int and value >= 0 for value in values) else None
    return totals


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
                usage = event.get("usage") or {}
                metrics = {target: usage[source] for source, target in
                           [("inputTokens", "prompt_tokens"), ("outputTokens", "completion_tokens"), ("cacheReadTokens", "cached_tokens")]
                           if type(usage.get(source)) is int and usage[source] >= 0}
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
        "extra": {"source_format": "dsh-headless-jsonl", "dsh_final": final, "unmapped_events": unmapped, "truncated_events": truncated},
    })
