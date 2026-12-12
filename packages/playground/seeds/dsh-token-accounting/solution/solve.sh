#!/bin/sh
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT=${TASK_WORKSPACE:-/app/work}
cp "$HERE/usage.py" "$ROOT/usage.py"
cd "$ROOT"
python3 report.py events.jsonl out/summary.json
