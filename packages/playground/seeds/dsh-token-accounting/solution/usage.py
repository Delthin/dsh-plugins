def summarize(events):
    steps = [event.get("usage") or {} for event in events if event["type"] == "step_end"]

    def total(key):
        if not steps or any(step.get(key) is None for step in steps):
            return None
        return sum(step[key] for step in steps)

    fresh = total("inputTokens")
    cached = total("cacheReadTokens")
    return {
        "prompt": None if fresh is None or cached is None else fresh + cached,
        "cached": cached,
        "completion": total("outputTokens"),
    }
