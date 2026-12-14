# Delthin DSH Plugins Monorepo

[![tool-wrap npm version](https://img.shields.io/npm/v/%40delthin%2Fdsh-tool-wrap?style=flat-square&label=tool-wrap)](https://www.npmjs.com/package/@delthin/dsh-tool-wrap)
[![agent-roles npm version](https://img.shields.io/npm/v/%40delthin%2Fdsh-agent-roles?style=flat-square&label=agent-roles)](https://www.npmjs.com/package/@delthin/dsh-agent-roles)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-8A2BE2?style=flat-square)](https://www.apache.org/licenses/LICENSE-2.0)
[![LINUX DO 社区](https://img.shields.io/badge/LINUX%20DO-%E7%A4%BE%E5%8C%BA-FFB000?style=flat-square)](https://linux.do/)

交流社区：[LINUX DO](https://linux.do/)。

本仓库收录 9 个已在 npm 公开发布的 DeepSeek Harness（DSH）插件。

语言与文档：[English](./README.en.md) | [发布与市场维护指南](./docs/releasing.md) | [日常维护说明](./docs/package-handoff.md) | [许可证](./LICENSE)

## 插件包一览

每个子包拥有独立入口及中英文说明、变更记录；带 UI 的包另有客户端 bundle、图标和多语言资源。Cardex 和 Session Search Index 仅服务端，无客户端 UI。配置细节与使用说明见各包文档。

| 工作区目录 | 包名 | 当前版本 | 许可证 | DSH 宿主范围 (`engines.dsh`) | 核心职责与关键约束 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [`packages/feishu-notify`](./packages/feishu-notify/README.md) | `@delthin/dsh-feishu-notify` | `1.2.2` | `Apache-2.0` | `>=0.2.1-rc.5 \|\| >=0.2.2-rc.1 \|\| >=0.2.3-alpha.4` | 飞书通知与完成提醒。`notify_user` 仅在整体工作持续至少 3 分钟收尾时调用一次；`feishu_notify` 的 `status` 不发消息，`test` 真实发送且绕过开关与免打扰；`AppSecret` 仅通过 Web UI 录入并以 `0600` 权限原子写入私有存储。 |
| [`packages/agent-roles`](./packages/agent-roles/README.md) | `@delthin/dsh-agent-roles` | `0.9.1` | `Apache-2.0` | `>=0.2.2-rc.3 \|\| >=0.2.3-alpha.4` | 基于 DSH 原生 Agent Team 的角色管理与委派。首次启动默认为空角色列表，保留数据目录中的角色与运行记录，运行数据不入库。 |
| [`packages/codex-bridge`](./packages/codex-bridge/README.md) | `@delthin/dsh-codex-bridge` | `0.2.2` | `Apache-2.0` | `>=0.2.1-rc.5 \|\| >=0.2.2-rc.1 \|\| >=0.2.3-alpha.4` | Codex Bridge 支持 Ultra 团队协作、Persistent 限时任务和 Astra 音视频分析。Fast 优先路由与 `service_tier: "priority"` 转发。`provider`、`sourceURL`、`targetURL` 必须显式完整填写后才启用 Fast，否则 Standard 模式正常工作、Fast 请求直接报错；`roleRunsPath` 为可选只读配置，不存在时普通会话照常运行。 |
| [`packages/tool-wrap`](./packages/tool-wrap/README.md) | `@delthin/dsh-tool-wrap` | `1.4.3` | `Apache-2.0` | `>=0.2.2-rc.1 \|\| >=0.2.3-alpha.4` | 按需工具定义发现与 PTC 桥接。正式工具名 `unwrap`（`discover_tools` 为旧会话兼容别名）、服务名、设置 ID 及配置文件名 `tool-discovery.json` 保持稳定；插件默认关闭（非宿主 PTC 模式关闭），`origin-bootstrap` 先于 `tools` 注册；仅首次安装或升级涉及 `toolDiscoveryOriginsReady` 来源门控时需重启生效，设置页启用开关与配置保存对后续 prompt 立即生效。 |
| [`packages/global-pins`](./packages/global-pins/README.md) | `@delthin/dsh-global-pins` | `0.2.3` | `Apache-2.0` | `>=0.2.2-rc.1 \|\| >=0.2.3-alpha.4` | 以原生会话行集中展示置顶对话，支持工作区内／上方两种位置，继承当前主题、状态和菜单。 |
| [`packages/cardex`](./packages/cardex/README.md) | `@delthin/dsh-cardex` | `0.1.4` | `Apache-2.0` | `>=0.2.2-rc.1 \|\| >=0.2.3-alpha.4` | 将讨论整理为 Markdown 知识卡片、三级知识树与离线 HTML 图谱；归档调用模型，并保留对应的原始问答。 |
| [`packages/gen-card`](./packages/gen-card/README.md) | `@delthin/dsh-gen-card` | `0.3.1` | `Apache-2.0` | `>=0.2.3-alpha.2` | 在对话里把上传的照片和生成图排成画册，阅读图文和图表，或调整计划、填写表单，提交后让助手继续处理。 |
| [`packages/playground`](./packages/playground/README.md) | `@delthin/dsh-playground` | `1.1.0` | `Apache-2.0` | `>=0.2.3-alpha.2` | 用三次数字采样核对不同渠道的模型指纹，再用 12 道预设题或自选任务比较交付结果，找出换模型后退步的题目。 |
| [`packages/session-search-index`](./packages/session-search-index/README.md) | `@delthin/dsh-session-search-index` | `0.1.1` | `Apache-2.0` | `>=0.2.3-alpha.4` | 重启后复用会话全文索引，保留官方工具与工作区权限。 |

各包英文文档：[`packages/feishu-notify/README.en.md`](./packages/feishu-notify/README.en.md)、[`packages/agent-roles/README.en.md`](./packages/agent-roles/README.en.md)、[`packages/codex-bridge/README.en.md`](./packages/codex-bridge/README.en.md)、[`packages/tool-wrap/README.en.md`](./packages/tool-wrap/README.en.md)、[`packages/global-pins/README.en.md`](./packages/global-pins/README.en.md)、[`packages/cardex/README.en.md`](./packages/cardex/README.en.md)、[`packages/playground/README.en.md`](./packages/playground/README.en.md)。

## 许可证与授权边界

本仓库及各子包统一采用 `Apache-2.0` 开源许可证（[LICENSE](./LICENSE)）。在遵守许可证条款的前提下，允许个人与商业用途的使用、修改与分发；重新分发源码或衍生作品时需保留许可证、版权及相关声明，并对修改过的文件作出说明，专利授权与终止条款等均以 [LICENSE](./LICENSE) 原文为准。

商业使用无需另行付费获取授权，衍生作品整体亦不强制开源。历史已按 `MIT` 许可证发布的旧版本（含 `@delthin/dsh-agent-roles` `<= 0.4.0` 历史版本及 `@delthin/dsh-fast` `<= 0.1.2` 已发布版本），其对应版本的既有 MIT 授权不撤回。

## 安装与加载

各插件单独安装。请按需在对应的 DSH 运行环境或 profile 目录中选择所需的包：

```bash
npm install @delthin/dsh-feishu-notify
npm install @delthin/dsh-agent-roles
npm install @delthin/dsh-codex-bridge
npm install @delthin/dsh-tool-wrap
npm install @delthin/dsh-global-pins
npm install @delthin/dsh-playground
```

请使用 `@delthin/dsh-gen-card` 0.3.0 或更高版本，将当前对话里的上传图和生成图做成[多图画册](./packages/gen-card/README.md)。

打开 **评测工作台 → [模型指纹](./packages/playground/README.md#核对模型指纹)**，选择一条 DSH 路由，即可用三次模型请求查看候选排名和历史结果。指纹检测按渠道计费，无需容器；运行[预设任务](./packages/playground/README.md#用预设题组比较模型)需要 Harbor 0.27.0 和 Docker。

如需从本仓库源码生成离线安装包进行本地隔离验证，可在通过根级检查后执行：

```bash
npm pack --workspace @delthin/dsh-feishu-notify
npm pack --workspace @delthin/dsh-agent-roles
npm pack --workspace @delthin/dsh-codex-bridge
npm pack --workspace @delthin/dsh-tool-wrap
npm pack --workspace @delthin/dsh-global-pins
npm pack --workspace @delthin/dsh-cardex
npm pack --workspace @delthin/dsh-playground
```

随后将生成的 `.tgz` 包或子包入口按当前 DSH 宿主的本地插件接入与补丁导入流程加载到目标 profile，并在 Web UI 设置页完成各包配置。

## 环境与版本兼容要求

- **根工程开发要求**：`Node.js >= 22.19.0`，`npm >= 11.5.1`。
- **GitHub Actions CI 矩阵**：`Node.js 22` / `24`，`npm 11.12.1`。
- **源码形态**：JavaScript 源码；GenCard 和 Playground 的客户端需通过各包的 `build` 脚本生成。
- **DSH 宿主支持**：各包保留各自的最低支持版本，并支持 `0.2.3-alpha.4`。运行 DSH 0.2.3 alpha 版本时，Node.js 需满足 `^24.22.3 || >=26.13.1`。

## 本地开发与校验工作流

根目录不提供聚合的 `npm test` 脚本，开发与发布前校验统一使用以下根级命令：

1. **安装依赖（禁用生命周期脚本）**
   ```bash
   npm ci --ignore-scripts
   ```
2. **静态与单元检查**
   ```bash
   npm run check
   ```
   逐包执行语法检查、单元测试、`package.json` 清单校验、YAML 校验、locale 完整性检查及版本范围核对。
3. **公开与隐私边界审计**
   ```bash
   npm run check:public
   ```
   扫描工作区是否残留运行态数据、常见密钥格式、本机绝对路径或本地私有内容。
4. **打包与隔离安装验证**
   ```bash
   npm run check:pack
   ```
   对各个子包分别执行 `npm pack`，在临时隔离目录中独立安装 tarball，使用空 `DSH_HOME` / 临时 profile 并清空 `NODE_PATH`，验证根导出及适用 UI 包的 `client`、`bootstrap` 入口，并基于打包产物运行现有测试套件。仅检查 Cardex可使用 `-- --package=cardex`；默认检查仍覆盖全部包。

## 安全、隐私与仓库边界

- **入库范围**：仓库仅保存插件源码、虚构测试夹具（fixtures）、自动化测试、文档与静态资源。`node_modules/`、运行 profile、`DSH_HOME`（`home/`）、`.env*`、`.npmrc`、`seed-roles`、运行日志/缓存/`runs` 目录及 `.tgz` 产物严禁入库。
- **关键运行安全约束**：
  - `@delthin/dsh-codex-bridge` 会将请求原始 `Authorization` 请求头转发至所配置的 `targetURL`，必须仅配置完全受信任的目标网关；`priority` 档位可能产生更高计费且不保证必然降低延迟。
  - `@delthin/dsh-feishu-notify` 的 `AppSecret` 仅限 Web UI 录入并以 `0600` 权限落盘，不通过环境变量或仓库文件回填。
  - `@delthin/dsh-tool-wrap` 不提升工具执行权限；开启工具介绍自动生成时会调用当前默认模型，可能产生模型调用费用。
  - **Playground**：模型指纹通过所选 DSH 路由发出独立请求，题面、数字与排名保存在本机。首次检测需联网下载参考库。只在隔离环境中运行来源可信的任务。
