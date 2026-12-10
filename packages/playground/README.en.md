# DSH Playground

[中文](./README.md)

Open **Evaluation workbench** in the DSH sidebar to version Harbor tasks, run isolated evaluations, inspect live stages, logs, rewards and artifacts, and rerun an original configuration. History persists independently of conversations.

## Install and calibrate

Requires DSH ≥0.2.3-alpha.2, Node.js ≥22.19.0, Harbor 0.27.0 and Docker Engine. Install the local package directory through **Plugins → Add plugin**, then enable it. Set the Harbor executable path under Runtime and check dependencies. See [Harbor installation](https://harborframework.com/docs/getting-started).

Four bundled tasks cover CSV order cleaning, SQLite monthly net revenue, documentation publishing and procurement-plan isolation. Newly added examples appear after a plugin update; existing task versions and history remain unchanged.

- **CSV order cleaning** produces `cleaned.csv` and `summary.json`, covering latest valid records, timestamp ties, exact decimals, empty input and source preservation.
- **SQLite monthly net revenue** accepts a read-only `query.sql`, covering refund-month attribution, multiple refunds, year boundaries, refund-only months, cancelled orders and integer-cent totals.

Run `nop` first (expected reward 0), then `oracle` (expected reward 1) for each task. Confirm each trial explicitly. Trials run one at a time without automatic retries. Author-side calibration is separate from recorded workbench trials.

## Tasks and results

The task page shows the instruction. Expand its editor to change existing files and the reward threshold; save under a new version name to create an immutable snapshot. Closing the editor or pressing Escape discards unsaved changes. Old results retain their original version and rule.

Import trusted Harbor task directories containing `instruction.md`, `task.toml`, `environment/Dockerfile` and `tests/test.sh`. Tasks use schema 1.4 and the [native Harbor format](https://harborframework.com/docs/task-format). Imports allow 2000 files, 16 MiB total and 2 MiB per file. Symlinks and credentials are rejected. Tasks execute Dockerfiles, solutions and tests: trust the source before importing.

Stages come from Harbor lifecycle events. A successful process exit is not a passing grade: the verifier must return the configured numeric reward and meet the threshold. Errors, timeouts, cancellation and interruption preserve their reasons. Model pass rates use only valid passed/failed model trials and show their sample count.

Results show configuration, elapsed time, reward, tokens and cost; unavailable metrics remain unknown. Inspect native `result.json`, verifier evidence, agent logs and artifacts. Model trials retain native DSH events in `dsh.jsonl` and export parseable trajectories to Harbor-standard `trajectory.json` (ATIF-v1.8). Text previews support files up to 2 MiB; binary and larger files show their size. Reruns create independent records with the original version, rule and settings.

## Models and isolation

In Runtime, choose Reuse a DSH model route and enter an enabled provider and model ID. The host native model service handles requests using its existing login and gateway authorization; upstream credentials remain on the host. The container connects through Docker Desktop's host address with a trial-scoped token restricted to the selected model. This endpoint closes when the run ends. This mode supports text and terminal-tool tasks; host attachments are not forwarded.

Alternatively, configure DeepSeek API or OpenAI-compatible API independently and supply the host-only `DSH_PLAYGROUND_API_KEY`. Confirm the route, model, timeout and budget before a trial; never place secrets in task files or the settings form. **The monetary budget is an authorization record, not an enforced spending cap.** Set a hard limit at the provider. Execution time is automatically limited.

DSH runs inside the task container with a fresh home, without the current conversation, host profile or personal memory. Bundled tasks use a separate network-disabled verifier container. Only oracle receives the reference solution. Initial model setup downloads Node.js and a pinned DSH version in the container.

## Verifiable-reward environment alignment

Tasks follow Terminal-Bench's separation of instruction, environment, reference solution and verifier. Harbor resets each trial into clean containers and grades real artifacts, CLI/API behavior and hidden checks. Bundled verifiers retain original source material to reject input tampering before grading.

This covers the calibration and evaluation stage of reinforcement learning with verifiable rewards (RLVR). Harbor task packages and native results can be reused by training systems. DSH trajectories retain native JSONL alongside ATIF-v1.8 instructions, model output, tool calls and their matching observations. Truncated and unmappable source events remain in ATIF extra fields; unreported tokens, costs and timestamps remain unknown. A Gymnasium reset/step training interface is not included.

## History and stopping

Data lives under `$DSH_HOME/plugin-data/playground-88e8a75e/`. Closing the page does not stop a run. Stop cancels only this plugin's active trial. Uninstall removes the interface and interrupts active work while preserving history; interrupted records remain visible after restart. Forced termination may leave Harbor containers that require inspection using the recorded trial name.

The agent tool can read tasks and evidence, save versions and configure models. Importing new directories, changing the executable, starting/stopping trials and confirming budgets are interface actions.

## License

[Apache-2.0](./LICENSE). Harbor and Terminal-Bench are separate projects.
