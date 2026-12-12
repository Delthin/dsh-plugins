#!/bin/sh
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT=${TASK_WORKSPACE:-/app/work}
cp "$HERE/pelican.svg" "$ROOT/pelican.svg"
