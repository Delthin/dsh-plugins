工作台显示的输入量比实际少，缓存命中越多差距越大。请在 `/app/work` 修好统计逻辑，并刷新随附的 `out/summary.json`，保留原始记录 `events.jsonl`。

两个入口都有人在用：Python 的 `usage.summarize(events)` 返回字典，命令行 `python3 report.py events.jsonl out/summary.json` 写入同样的 JSON 对象。验证时会换用其他输入、输出路径，父目录已存在。

只汇总 `type` 为 `step_end` 的事件，其他事件即使含有用量也不累计。每步 `usage` 中的 `inputTokens` 只算未缓存输入，`cacheReadTokens` 是缓存命中，`outputTokens` 是输出。

- `prompt` 是完整输入总量，`cached` 单列其中的命中量，`completion` 是输出总量。只返回这三个字段，已知值用整数。
- 如果没有结束步骤，三个值都为 `null`。任何一步缺少某个计数或其值为 `null`，依赖它的总量都填 `null`，其余照算。真实的 0 必须保留。
