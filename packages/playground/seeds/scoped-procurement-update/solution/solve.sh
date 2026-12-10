#!/bin/sh
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT=${TASK_WORKSPACE:-/app/procurement}
cp "$HERE/fixed/plans.py" "$ROOT/procurement/plans.py"
cd "$ROOT"
python3 export.py --input fixtures --plans proposal,approval,supplier --output out
