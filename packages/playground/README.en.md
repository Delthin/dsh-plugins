# DSH Playground

[中文](./README.md)

**When two providers list the same model but behave differently, check the fingerprint first, then compare what they deliver.** [Fingerprints](#check-a-model-fingerprint) ranks the closest matches based on three number prompts. [Experiments](#compare-models-on-a-fixed-set-of-tasks) runs identical task versions and tests to show where a change of model helped or hurt.

## Install and open the workbench

1. As the DSH owner, open **Plugins → Add plugin → Install a third-party plugin**. Enter `@delthin/dsh-playground@1.1.0`, install it and enable it. You can also enter the absolute path to a local `packages/playground` directory containing the built `client.js`.
2. Open **Evaluation workbench** in the sidebar. With a configured DSH model route you can go straight to **Fingerprints**. The first check needs network access to download the reference bank.
3. To try task evaluation first, [prepare the task environment](#prepare-the-task-environment) and [calibrate the CSV task](#calibrate-the-verifier-with-csv-orders). The original program and the reference solution both run without a model call.

The workbench requires DSH ≥0.2.3-alpha.2, Node.js ≥22.19.0 and `python3` on the host to initialize the bundled tasks. Node.js must also satisfy your DSH version. For example, DSH 0.2.3-alpha.2 requires `^24.22.3 || >=26.13.1`.

## Check a model fingerprint

Select a DSH provider and model under **Fingerprints**. Select **Check fingerprint**, review the round budget, overall timeout and per-request output limit, then select **Confirm budget and start**. These values come from **Runtime**. The budget records authorization; your provider controls spending limits.

The workbench sends three independent prompts in sequence through the selected route. Each asks for about 300 integers from 1 to 355 in randomly chosen wording and language. [Dubias](https://lm.ikale.io/docs/principles/) compares number frequencies, last digits and ordering with the reference bank on your host.

**Check the usable sample count before interpreting the closest match.** For example, a requested ID rank of `1 / 84` puts that ID first among the 84 candidates in that bank. Expand **Number samples** to inspect each prompt, the integers used and the target count.

- **Bank confidence** compares only models in the bank. With too few samples you may see a ranking without confidence or no ranking. A provider alias may not match any ID in the bank.
- **To compare two providers**, check the same model on both. Select one result in **Check history** and a second ranked result under **Compare with**. When tracking changes over time, prefer checks using the same bank version.

The workbench saves prompts, parsed integers and rankings on the host. It caches the [reference bank](https://lm.ikale.io/docs/sdk/data/) and periodically checks for updates. Fingerprints stay separate from task pass rates. **Stop check** cancels the current request and prevents further prompts. Requests already sent may incur charges.

## Prepare the task environment

**Only task trials require Docker and Harbor.** Install Docker Engine, Docker Compose and [Harbor 0.27.0](https://docs.harborframework.com/getting-started/installation) on the host. Harbor requires Python ≥3.12 and manages containers, runs tasks and collects grades.

With `uv`, you can install the pinned version and check the tools on the host:

```bash
uv tool install --python 3.13 'harbor==0.27.0'
command -v harbor
harbor --version
docker compose version
docker info
```

Open **Evaluation workbench → Runtime** and select **Check dependencies**. Make sure the DSH service can run `docker`. If Harbor works in your terminal but the service cannot find it, paste the absolute path from `command -v harbor` into **Harbor executable path**, save the settings and check again.

## Choose a preset task set

Open **Experiments** and start a new experiment. Select a set to check all four of its tasks, then adjust the selection as needed. Switching sets replaces the selection. When you copy a run, its original task and version stay selected.

- **Everyday DSH** uses synthetic workspaces. [Fix cache accounting and refresh a saved report](./seeds/dsh-token-accounting/instruction.md), [trace a routing failure to its source](./seeds/dsh-route-incident/instruction.md), [reschedule a meeting without duplicating classes](./seeds/dsh-calendar-plan/instruction.md) and [apply the final edit scope to a bilingual announcement](./seeds/dsh-release-scope/instruction.md).
- **Popular challenges** include [four pairs of trick questions](./seeds/reasoning-pairs/instruction.md), [the 24 game](./seeds/make-24/instruction.md), [ARC-AGI-2 grids](./seeds/arc-agi-grids/instruction.md) and [a pelican riding a bicycle](./seeds/pelican-bicycle/instruction.md).
- **Code & data** covers CSV, [SQLite](./seeds/sqlite-monthly-revenue/instruction.md), [documentation builds](./seeds/published-guide-update/instruction.md) and [procurement exports](./seeds/scoped-procurement-update/instruction.md).

Open the pelican task and select **View reference drawing** to see an example before running a model. Select **View SVG** on a run or open paired results to compare same-path drawings side by side. **The score covers SVG structure only.** Check whether the bill and pouch are recognizable, the legs straddle the frame and the feet touch the pedals.

### Sources and scoring

The grid task uses three [ARC-AGI-2 public training problems](https://github.com/arcprize/ARC-AGI-2). All three grids must match to pass the single task. The pelican task adapts [Simon Willison’s SVG comparison](https://simonwillison.net/2026/Sep/4/astra-pelicans/). The car wash question pairs [Opper’s scenario](https://opper.ai/blog/car-wash-test) with a pickup variant.

The original DSH scenarios draw on repository fixes in [SWE-bench](https://www.swebench.com/), terminal deliverables in [Terminal-Bench](https://www.tbench.ai/) and verifiable instructions in [IFBench](https://arxiv.org/abs/2507.02833). Scores measure these tasks under DSH and are not comparable to full benchmark leaderboards.

## Calibrate the verifier with CSV orders

In **Datasets & Tasks**, select [CSV order cleaning](./seeds/csv-order-cleaning/instruction.md) (`CSV 订单清洗与汇总`), version `v1`. Select **Run trial** twice, once for each runner below. Confirm each run and select **Start trial**.

| Runner | What it checks | Expected result |
| --- | --- | --- |
| Unchanged baseline (`nop`) | The tests should catch the defect in the original program. | Reward `0`, failed |
| Reference calibration (`oracle`) | The bundled reference solution should pass the same tests. | Reward `1`, passed |

Open **Verifier & Grading** for the `oracle` run. Look for checks covering the bundled input, ties and validation, empty input, and source preservation. In **Evidence & Artifacts**, select `summary.json` and check that its path ends in `out/summary.json`. Of eight input rows, three are invalid and two are duplicate valid records, leaving three orders.

The latest record for `o-2` is a cancellation. It stays in `cleaned.csv` but contributes nothing to paid revenue. The expected `paid_total` is the string `"10.09"` (`9.99 + 0.10`). Check the retained rows first to distinguish a deduplication error from a summation error.

A run passes when the verifier returns a numeric reward at or above the threshold. All bundled tasks start with the rule `reward ≥ 1`. If the original program passes or the reference solution fails, check the task version, tests and pass rule before comparing models. Author calibration is shown separately from your own run history.

## Compare models under the same conditions

1. In **Runtime → Reuse a DSH model route**, select a host provider and model. Set the maximum output per request, timeout and budget, then select **Save settings**. Switching providers clears the model selection.
2. Return to the same task version and choose **Run trial → DSH model trial**. Review the model and budget, then confirm both the budget and the run. Trials run one at a time, without automatic retries.
3. To compare models, keep the task version, pass rule, output limit and timeout fixed. Save the new model and select **Run trial** on the task page. To test the same configuration again, open a past run and choose **Rerun exact config**. This creates a new record with the original task version, rule and settings.

**The 30–900 second timeout covers model execution only.** Environment setup, runner installation and grading take additional time. The budget records your authorization. Set a hard spending limit at the provider.

## Compare models on a fixed set of tasks

Save the default model, output limit, timeout and budget under **Runtime**, then open **Experiments**. Alternatively, choose **Compare a copy** in a finished DSH run to lock its task version and baseline model. This copies the configuration and runs a fresh baseline. The original score stays in its own record.

1. Choose one version of each task. The first model is the baseline. Select **Add model** for each candidate. Experiment choices leave your default settings intact.
2. Set **Trials per combination**. For example, 4 tasks × 3 models × 3 repetitions produce 36 independent trials. Each experiment supports up to 100 trials.
3. Select **Review plan** and check the routes, context windows, versions, rules and total authorization. Confirm and select **Start experiment**. Trials run sequentially, one round at a time. Each trial may make multiple model requests.

**Stop experiment** cancels the active trial and keeps unstarted combinations pending. Execution errors and interruptions also pause pending work. Reopen the experiment, choose **Resume pending trials**, review the remaining scope and budget, and confirm. Previously started slots are not retried automatically.

### Check regressions and consistency

Only trials belonging to this experiment count. Each candidate is paired with the baseline on the same task and repetition. A baseline pass followed by a candidate failure is a regression; the reverse is an improvement. Pairs without valid grades or with incompatible conditions are shown separately. Select the comparison outcome to inspect matching artifacts or logs, or select a trial to open its trace.

**Passed every time** divides tasks that passed all repetitions by tasks with valid grades for every repetition. If one of four tasks has a timeout, and two of the other three always pass, the result is `2/3`. Mean time covers finished trials, including setup and grading. Total cost stays unknown if any finished trial lacks a cost record.

### Regrade without replacing the original score

Open a passed or failed original run in **Runs & Traces** and choose **Regrade**. Both options save a linked record without adding a model trial or changing experiment or matrix scores.

- **Threshold only** evaluates the recorded reward against a new threshold. A reward of `1` fails if you raise the threshold from `1` to `2`. Docker is not required.
- **Rerun verifier** uses the original artifacts with a separate Harbor verifier, without running a model. Edit files under `tests/` in **Files & Versions**, save a new version, then select it from the original run. You can also recheck the original version.

The source must retain a readable result, artifact manifest and all required files. Start a new trial if the instructions, inputs, environment or deliverable requirements changed, or if an artifact is missing.

## Compare historical results

In **Compare**, each row represents one task version and pass rule. The `nop` and `oracle` baselines have their own columns. The same model can appear in different columns for different providers, context windows, output limits, timeouts or runtime versions. Expand **Configuration** to check the settings. Select a populated cell to open its most recent run.

For example, one pass, one failure and one timeout produce `1/2` passed and one unscored run. Mean reward uses the two scored runs. The overall model pass rate includes all scored model trials and excludes calibrations.

Choose **Compare this version** to select runs from the row. To pick a baseline yourself, open **Runs & Traces**, check the baseline first, then the candidates, and select **Compare selected**. You can compare 2–4 runs side by side. The first column is the baseline. The text diff shows up to 350 lines of the first two runs’ logs or matching text files.

## Investigate a result and export evidence

In **Runs & Traces**, search by task, version, model or run ID. Closing the page leaves the trial running. Reopen the workbench to follow it.

| Result | Next step |
| --- | --- |
| Execution completed but the task failed | Check the reward key, threshold and failure reason in **Verifier & Grading**. Inspect the actual output in **Evidence & Artifacts**. |
| Setup takes longer than expected | Follow the installation in **Logs**. Docker caches the pinned Node.js and DSH runtime. Reused build steps show `CACHED`. |
| Timeout, execution error or missing reward | Locate the affected stage in **Trace & Waterfall** and inspect its logs. Runs without a valid reward are unscored. |
| Cancelled or interrupted | **Stop run** cancels the current trial. Unloading the plugin interrupts an active trial and preserves history. After a forced shutdown, use the trial name to identify any remaining containers. |

Run details show elapsed time, input and output tokens, and cost when available. Input totals include cache hits. Missing metrics stay unknown. Model trials keep the original events in `dsh.jsonl` and, when conversion is possible, the tool calls and results in `trajectory.json` using Harbor’s ATIF-v1.8 format. Check `extra` for truncated or unmapped events.

After a run ends, download one file from **Evidence & Artifacts** or select **Export run** for a ZIP. `run.json` contains settings and grading, `task/` contains the original task snapshot and `evidence/` contains the collected logs, traces and artifacts. Text previews are limited to 2 MiB. Downloads and exports allow 64 MiB per file and 256 MiB of source files per archive.

**Share a single artifact when only the output is needed.** A full ZIP may contain reference solutions, hidden tests, paths and input data. Recognized credentials are redacted from text. Binary files are preserved as-is. Review files before sharing them.

## Import a task and save a new version

In **Datasets & Tasks → Import task**, enter an absolute path to a trusted directory on the host. Follow the [Harbor task structure](https://docs.harborframework.com/tasks/overview) and see the [CSV task configuration](./seeds/csv-order-cleaning/task.toml) for a schema 1.4 example.

```text
instruction.md          Task instructions
task.toml               Environment, timeouts, artifacts and verification
environment/Dockerfile  Task image
tests/test.sh           Verifier entry point that writes the reward
solution/solve.sh       Reference solution for oracle runs
```

Import requires the first four files. Each task may have up to 2,000 files, 16 MiB total and 2 MiB per file. Remove symlinks and credentials, and review the build scripts, solution and tests before running them. Bundled tasks use a [separate verifier](https://docs.harborframework.com/tasks/separate-verifier) in a network-disabled container. Imported tasks control their own isolation settings.

To edit an existing file or pass rule, select the base version and choose **New immutable version**. In **Files & Versions**, edit the files, enter a unique version label, reward key and pass threshold, then select **Save immutable version**. Calibrate the new version separately. Past runs retain their original version and rule.

## Model connections and data safety

- **Host route:** Upstream credentials stay on the host. The task container uses `host.docker.internal` to reach a host loopback port with a temporary token restricted to this trial and model. This route supports text and terminal tools; it does not forward host attachments.
- **Direct API:** Select DeepSeek API or OpenAI-compatible API and set `DSH_PLAYGROUND_API_KEY` in the host environment. The key is passed to the runner inside the container. Use a dedicated key with a spending limit. Keep secrets out of the settings form and task files. Compatible APIs also require an HTTPS endpoint without credentials or query parameters, a context window and a maximum output per request.
- **Runtime:** DSH model trials use Docker BuildKit and Debian or Ubuntu task images for Linux x86-64 or ARM64. The first build needs Docker Hub and npm. Missing Git, curl or CA certificates are installed with `apt-get`. Each trial gets a fresh task container and DSH home, without your current conversation, host profile or personal memory.
- **History and permissions:** Data lives in `$DSH_HOME/plugin-data/playground-88e8a75e/`. The `playground` tool can read the model catalog, tasks, experiments, runs, evidence and fingerprint summaries, and save task versions and model settings. Only the UI can import directories, change the Harbor path, start or stop fingerprint checks and runs, resume experiments, regrade and confirm a budget.

## Troubleshooting

**A listed model cannot connect.** Check the login and quota for the selected route. If a fingerprint check cannot load the bank, verify host network access. For a Docker trial using a host route, also check that the container can reach the host via `host.docker.internal`.

**A rerun still uses the previous model.** Reruns lock the original settings. To switch models or replace a retired model, save the new choice in Runtime and start a new trial from the task page.

**The old UI remains after an update.** Let any active trial finish, disable and re-enable Playground in Plugins, then reload the page.

[Apache-2.0 license](./LICENSE) · [Third-party notices](./NOTICE) · [Dubias SDK license](./vendor/lmfpd-sdk/LICENSE)
