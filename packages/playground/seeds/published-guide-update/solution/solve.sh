#!/bin/sh
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT=${TASK_WORKSPACE:-/app/site}
cp "$HERE/fixed/build.py" "$ROOT/scripts/build.py"
cp "$HERE/fixed/render.py" "$ROOT/publisher/render.py"
cp "$HERE/fixed/release.py" "$ROOT/publisher/release.py"
cd "$ROOT"
python3 scripts/build.py --release releases/1.4.1.json --output dist
