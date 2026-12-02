#!/bin/sh
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT=${TASK_WORKSPACE:-/app/sqlite-revenue}
cp "$HERE/query.sql" "$ROOT/query.sql"
cd "$ROOT"
python3 report.py --database input/orders.sqlite --query query.sql --output out/monthly.csv
