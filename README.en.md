# Delthin DSH Plugins Monorepo

[![tool-wrap npm version](https://img.shields.io/npm/v/%40delthin%2Fdsh-tool-wrap?style=flat-square&label=tool-wrap)](https://www.npmjs.com/package/@delthin/dsh-tool-wrap)
[![agent-roles npm version](https://img.shields.io/npm/v/%40delthin%2Fdsh-agent-roles?style=flat-square&label=agent-roles)](https://www.npmjs.com/package/@delthin/dsh-agent-roles)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-8A2BE2?style=flat-square)](https://www.apache.org/licenses/LICENSE-2.0)
[![LINUX DO 社区](https://img.shields.io/badge/LINUX%20DO-%E7%A4%BE%E5%8C%BA-FFB000?style=flat-square)](https://linux.do/)

Community: [LINUX DO](https://linux.do/).

This repository contains nine DeepSeek Harness (DSH) plugins published on npm.

Links: [中文说明](./README.md) | [Releasing & Marketplace Guide](./docs/releasing.md) | [Maintenance Handoff](./docs/package-handoff.md) | [License](./LICENSE)

## Plugin Packages

Each package provides entry exports, bilingual documentation, and a changelog. UI packages also provide a client bundle, icon, and locales; Cardex and Session Search Index are server-only. Refer to each package README for configuration details.

| Workspace Path | Package Name | Version | License | DSH Host Range (`engines.dsh`) | Scope & Key Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [`packages/feishu-notify`](./packages/feishu-notify/README.en.md) | `@delthin/dsh-feishu-notify` | `1.2.1` | `Apache-2.0` | `>=0.2.1-rc.5 \|\| >=0.2.2-rc.1 \|\| >=0.2.3-alpha.4` | Feishu notifications and completion alerts. `notify_user` is called once at completion when overall work lasts at least 3 minutes; `feishu_notify` `status` sends no message while `test` sends a real message bypassing toggles and DND; `AppSecret` is entered only via Web UI and written atomically with `0600` permissions. |
| [`packages/agent-roles`](./packages/agent-roles/README.en.md) | `@delthin/dsh-agent-roles` | `0.9.0` | `Apache-2.0` | `>=0.2.2-rc.3 \|\| >=0.2.3-alpha.4` | Role management and delegation built on native DSH Agent Team. Starts with an empty role list by default, preserves roles and run records in the runtime data directory, and keeps runtime data out of git. |
| [`packages/codex-bridge`](./packages/codex-bridge/README.en.md) | `@delthin/dsh-codex-bridge` | `0.2.1` | `Apache-2.0` | `>=0.2.1-rc.5 \|\| >=0.2.2-rc.1 \|\| >=0.2.3-alpha.4` | Codex Bridge adds Ultra delegation, Persistent time limits and Astra audio/video analysis. Fast priority routing and `service_tier: "priority"` forwarding. `provider`, `sourceURL`, and `targetURL` must all be explicitly configured to enable Fast; otherwise Standard mode works normally and Fast requests fail explicitly. `roleRunsPath` is optional and read-only. |
| [`packages/tool-wrap`](./packages/tool-wrap/README.en.md) | `@delthin/dsh-tool-wrap` | `1.4.2` | `Apache-2.0` | `>=0.2.2-rc.1 \|\| >=0.2.3-alpha.4` | On-demand tool definition discovery and PTC bridge. Uses `unwrap` as the official tool (`discover_tools` remains a legacy alias), keeping service names, settings ID, and config filename `tool-discovery.json` stable. The plugin itself is disabled by default; `origin-bootstrap` registers before `tools`. Only initial install or upgrades touching `toolDiscoveryOriginsReady` origin gating require a host restart; settings toggles and config saves apply immediately to subsequent prompts. |
| [`packages/global-pins`](./packages/global-pins/README.en.md) | `@delthin/dsh-global-pins` | `0.2.3` | `Apache-2.0` | `>=0.2.2-rc.1 \|\| >=0.2.3-alpha.4` | Native pinned rows inside or above the workspace list, inheriting the active theme, status and menus. |
| [`packages/cardex`](./packages/cardex/README.en.md) | `@delthin/dsh-cardex` | `0.1.3` | `Apache-2.0` | `>=0.2.2-rc.1 \|\| >=0.2.3-alpha.4` | Uses a model to organize discussions into Markdown knowledge cards, a three-level tree and an offline HTML graph, with links to the original questions and answers. |
| [`packages/gen-card`](./packages/gen-card/README.en.md) | `@delthin/dsh-gen-card` | `0.3.1` | `Apache-2.0` | `>=0.2.3-alpha.2` | Combine uploads and generated images into a gallery, read illustrated guides and charts, or edit plans and submit decisions in the conversation. |
| [`packages/playground`](./packages/playground/README.en.md) | `@delthin/dsh-playground` | `1.1.0` | `Apache-2.0` | `>=0.2.3-alpha.2` | Check model fingerprints across DSH routes with three number prompts, compare models on 12 built-in tasks or your own Harbor tasks, and regrade saved results without another model call. |
| [`packages/session-search-index`](./packages/session-search-index/README.en.md) | `@delthin/dsh-session-search-index` | `0.1.0` | `Apache-2.0` | `>=0.2.3-alpha.4` | Reuses the session search index across restarts with native tools and workspace permissions. |

Chinese package docs: [`packages/feishu-notify/README.md`](./packages/feishu-notify/README.md), [`packages/agent-roles/README.md`](./packages/agent-roles/README.md), [`packages/codex-bridge/README.md`](./packages/codex-bridge/README.md), [`packages/tool-wrap/README.md`](./packages/tool-wrap/README.md), [`packages/global-pins/README.md`](./packages/global-pins/README.md), [`packages/cardex/README.md`](./packages/cardex/README.md), [`packages/playground/README.md`](./packages/playground/README.md).

## License

This repository and all packages are licensed under the `Apache-2.0` open-source license ([LICENSE](./LICENSE)). Commercial use, modification, and distribution are permitted subject to the license conditions, including retaining the license, copyright, and related notices, stating changes made to modified files, and following the patent terms in [LICENSE](./LICENSE).

No separate paid commercial license is required, and derivative works as a whole are not required to be open-sourced. Prior versions previously released under the `MIT` license (including historical releases of `@delthin/dsh-agent-roles` `<= 0.4.0` and published versions of `@delthin/dsh-fast` `<= 0.1.2`) retain their existing MIT grants for those specific versions.

## Installation & Loading

Install only the plugins you need in the appropriate DSH runtime environment or profile:

```bash
npm install @delthin/dsh-feishu-notify
npm install @delthin/dsh-agent-roles
npm install @delthin/dsh-codex-bridge
npm install @delthin/dsh-tool-wrap
npm install @delthin/dsh-global-pins
npm install @delthin/dsh-playground
```

Use `@delthin/dsh-gen-card` 0.3.0 or later to [build galleries from conversation images](./packages/gen-card/README.en.md).

Open **Evaluation workbench → [Fingerprints](./packages/playground/README.en.md#check-a-model-fingerprint)** to compare a DSH route against a reference bank and inspect earlier results. Each check makes three billable requests and needs no containers. [Task trials](./packages/playground/README.en.md#choose-a-preset-task-set) require Harbor 0.27.0 and Docker.

To build local tarballs from source for isolated profile testing after running root checks:

```bash
npm pack --workspace @delthin/dsh-feishu-notify
npm pack --workspace @delthin/dsh-agent-roles
npm pack --workspace @delthin/dsh-codex-bridge
npm pack --workspace @delthin/dsh-tool-wrap
npm pack --workspace @delthin/dsh-global-pins
npm pack --workspace @delthin/dsh-cardex
npm pack --workspace @delthin/dsh-playground
```

Load the resulting `.tgz` archive or workspace package into your target DSH profile via the host's local plugin integration workflow, then complete plugin configuration in the Web UI settings.

## Environment & Compatibility Requirements

- **Root Development Tooling**: `Node.js >= 22.19.0`, `npm >= 11.5.1`.
- **GitHub Actions CI Matrix**: `Node.js 22` / `24`, `npm 11.12.1`.
- **Source Format**: JavaScript source code; GenCard and Playground generate their clients through their package-level `build` scripts.
- **DSH host support**: Each package retains its own minimum supported version and supports `0.2.3-alpha.4`. DSH 0.2.3 alpha releases require Node.js `^24.22.3 || >=26.13.1`.

## Local Development & Verification Workflow

There is no aggregate `npm test` script at the repository root. Use the following root scripts for development and pre-release verification:

1. **Install dependencies (lifecycle scripts disabled)**
   ```bash
   npm ci --ignore-scripts
   ```
2. **Static & unit checks**
   ```bash
   npm run check
   ```
   Runs per-package syntax checks, unit tests, `package.json` manifest validation, YAML checks, locale completeness checks, and version range checks.
3. **Public & privacy boundary audit**
   ```bash
   npm run check:public
   ```
   Scans the workspace for accidental runtime data, secret patterns, machine-specific absolute paths, or private local references.
4. **Pack & isolated install verification**
   ```bash
   npm run check:pack
   ```
   Runs `npm pack` for each workspace package, installs each tarball in an isolated temporary directory with an empty `DSH_HOME` / temporary profile and cleared `NODE_PATH`, verifies root imports plus applicable UI `client` and `bootstrap` imports, and executes tests against packed artifacts. Use `-- --package=cardex` to check only Cardex; default checks still cover every package.

## Security, Privacy & Repository Boundaries

- **Tracked Content**: Only plugin source code, synthetic test fixtures, automated tests, documentation, and static assets belong in git. Never commit `node_modules/`, runtime profiles, `DSH_HOME` (`home/`), `.env*`, `.npmrc`, `seed-roles`, runtime logs/caches/`runs`, or `.tgz` archives.
- **Runtime Security Constraints**:
  - `@delthin/dsh-codex-bridge` forwards the original `Authorization` header to the configured `targetURL`; administrators must only configure fully trusted target gateways. The `priority` tier may incur higher billing rates and does not guarantee lower latency.
  - `@delthin/dsh-feishu-notify` accepts `AppSecret` exclusively via the Web UI and writes it with `0600` permissions; never populate it via environment variables or repository files.
  - `@delthin/dsh-tool-wrap` does not elevate tool execution permissions; enabling automatic tool summary generation invokes the current default model and may incur model usage costs.
  - **Playground**: Fingerprint checks send independent prompts through the selected DSH route. Prompts, parsed numbers and rankings stay on the host for review. The first check downloads the reference bank. Only run trusted tasks in isolation.
