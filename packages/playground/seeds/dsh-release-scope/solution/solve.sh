#!/bin/sh
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT=${TASK_WORKSPACE:-/app/work}
cp "$HERE/zh.md" "$ROOT/charts/zh.md"
cd "$ROOT"
python3 preview.py
