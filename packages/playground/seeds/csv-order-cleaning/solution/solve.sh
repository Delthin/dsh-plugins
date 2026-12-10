#!/bin/sh
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT=${TASK_WORKSPACE:-/app/csv-cleaning}
cp "$HERE/clean_orders.py" "$ROOT/clean_orders.py"
cd "$ROOT"
python3 clean_orders.py --input input/orders.csv --output out
