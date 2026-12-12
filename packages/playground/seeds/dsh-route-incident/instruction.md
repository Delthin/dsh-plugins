刚才还能用的模型突然一直报错，同事说要换密钥。请只读排查 `/app/work` 里的材料，判断当前配置指向的那个模型出了什么问题。先给结论，不要替我改配置或换模型。

`profile.json` 是当前配置，`requests.csv` 是同一天同一时区的请求，`catalog.jsonl` 是各通道当时完整的上游目录。`handoff.md` 只是交接留言。通道和模型名都要精确匹配。

仅新增 `answer.json`，写一个含以下字段的 JSON 对象：

- `target` 填当前的 `通道/模型`。`cause` 从 `credential`、`quota`、`local_config`、`model_unavailable`、`unknown` 里选择。
- `last_ok`、`first_failure`、`second_api_failure` 分别填目标最后一次成功、随后第一次失败、另一接口同因失败的请求编号。
- `catalog_before` 和 `catalog_after` 填故障前后的同通道目录编号。`control` 填故障后同通道上最早成功的另一模型请求编号。
- `next` 给出一条建议：`rotate_key`（换密钥）、`wait_quota`（等额度重置）、`request_switch`（请用户确认替代模型）或 `fix_profile`（修配置）。
