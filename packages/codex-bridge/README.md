# Codex Bridge

[English](./README.en.md) · [变更日志](./CHANGELOG.md)

在一个会话里调整推理强度和 Fast 速度，或让 Ultra 按需委派任务、让 Persistent 在限时内持续工作。使用 GPT-6.3 Astra 时，可直接提问音视频附件、本地文件或公网直链中的内容。

![模型选择器从左到右：常规推理「高」、滑块最右端的 Ultra、限时 1 小时的 Persistent](./picker.png)

## 在输入框选择模型和工作方式

点击输入框旁的模型名，再点弹窗中央的模型名即可更换模型。工作模式只对当前会话中选定的模型生效。角色会话沿用启动时的设置。

拖动推理滑块，标题会随手指或鼠标显示当前档位，松开保存。也可以让滑块获得焦点后按方向键调节。

- **Ultra** 位于支持该模式的模型滑块最右端。拖到这一档，模型会按当前会话的委派规则，把适合并行的工作交给 DSH 团队。无需安装角色插件；如果已启用，模型仍可按角色分工。成员受原有权限和并发限制约束，各自的模型调用会消耗额度。
- **Persistent**：点滑块右侧的 **∞** 开启，紫色轨道表示推理强度已固定。点轨道上的时间设置每轮上限，再点 **∞** 恢复常规推理。持续工作会加快额度消耗。模型可以反复调用工具验证结果，完成后提前结束。计时从本轮首次启用该模式的请求开始，压缩和重试沿用原截止时间；到时中断本轮，保留排队消息。下一轮重新计时。你也可以使用 DSH 停止按钮。

左上角闪电独立切换 **标准 / Fast**。也可以输入 `/fast on`、`/fast off`、`/fast toggle` 或 `/fast status`。上游决定 Fast 的可用性、速度和计费；切换到其他供应商前先关闭 Fast。

### 能选 Ultra，却看不到 ∞

模型目录分别声明是否支持 Ultra 和 Persistent。先在当前通道返回的目录中找到所选模型，查看它的 `supported_reasoning_levels`。如果列表中有 `ultra` 但没有 `persistent`，即使目录提供了持续工作指令和时间预算，选择器也不会显示 **∞**。

如果已有 `effort: "persistent"`，再检查 Codex Bridge 要求的另外两项：

- `model_messages.persistent_instructions` 至少包含一个非空白字符。
- `model_messages.persistent_turn_budget.budget_seconds` 必须是正整数，单位为秒。

## 让 Astra 阅读录屏和录音

选择 **GPT-6.3 Astra**，上传音视频、用 `@` 引用文件，或粘贴公网 HTTPS 媒体直链。例如：

> 看这段录屏第 15–25 秒，告诉我警报声响起时，界面上哪个按钮变灰了。

Astra 可调用 `read_media` 按时间段读取带时间戳的画面和原始音轨。单个源文件上限为 128 MiB，每次最多 60 秒、48 帧，每秒最多 12 帧。较长的视频可以分段提问；精细动作可以要求缩小时间范围、提高采样频率。

直链需要公网 IPv4、HTTPS 默认端口，且能直接取得文件。需要登录的分享页、视频网站播放页请先自行下载获准使用的文件。本机 FFmpeg 解码后会将选中的画面和声音发送给模型服务商；链接和路径会出现在对话记录里，请避免带有访问密钥的链接。

## 安装和配置

在 DSH 插件管理中安装并启用 `@delthin/dsh-codex-bridge`。从 `@delthin/dsh-fast` 升级时，先备份通道设置并停用旧包，只启用 Codex Bridge。需要 Node.js 22.19.0 或更高版本；音视频处理要求 DSH 服务的 PATH 能找到 `ffmpeg` 和 `ffprobe`。

先在 DSH 模型设置中配置使用 Responses 的供应商，再为插件设置下列参数。请将示例地址全部替换为信任的端点。

```yaml
- id: fast
  config:
    provider: my-codex
    sourceURL: https://gateway.example.com/v1/responses
    targetURL: https://gateway.example.com/backend-api/codex/responses
    catalogURL: https://gateway.example.com/v1/models
    catalogKeyEnv: MY_CODEX_KEY
```

`provider` 填供应商 ID，`sourceURL` 填 DSH 实际请求的完整地址，`targetURL` 是接收优先请求的地址。两者可以相同，例如使用同一个原生压缩入口。转发会携带原请求的认证头，地址不得包含凭证或片段。未配齐这三项时，普通会话可继续使用标准档。

工作模式还需要 Codex 兼容的模型目录 `catalogURL` 和 DSH 凭证引用名 `catalogKeyEnv`。只填引用名，密钥由 DSH 保管。目录每五分钟按需刷新；选择器只为已配置模型展示可用模式。目录连接失败时可切回常规，检查目录地址、凭证和服务端支持后重试。

旧版角色服务可选填 `roleRunsPath` 指向只读角色快照；相对路径以 DSH 服务的启动目录为准。

## 许可说明

自 `0.1.3` 起，本包采用 [Apache-2.0](./LICENSE) 开源许可证（参见仓库根目录 [LICENSE](../../LICENSE)），Copyright © 2026 Delthin。在遵守许可证条款的前提下，允许商业与非商业使用、修改及分发，无需另行付费获取商业授权，亦不强制衍生作品整体开源；分发时需保留许可证、版权及相关声明并标明修改文件，专利条款等以 [LICENSE](./LICENSE) 原文为准。历史版本 `<= 0.1.2`（含 npm 已发布的 `0.1.2`）已授予的 MIT 许可不撤回，历史 MIT 通知保留在 [LICENSE-MIT-legacy](./LICENSE-MIT-legacy)。
