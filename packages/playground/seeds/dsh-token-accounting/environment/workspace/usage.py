def summarize(events):
    usage = [event["usage"] for event in events if event["type"] == "step_end"]
    return {
        "prompt": sum(u["inputTokens"] for u in usage),
        "cached": sum(u.get("cacheReadTokens", 0) for u in usage),
        "completion": sum(u["outputTokens"] for u in usage),
    }
