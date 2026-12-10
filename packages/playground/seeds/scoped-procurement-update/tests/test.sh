#!/bin/sh
set -eu
mkdir -p /logs/verifier
python3 /tests/verify.py /app/procurement > /logs/verifier/details.json
python3 - <<'PY'
import json
from pathlib import Path
result = json.loads(Path("/logs/verifier/details.json").read_text())
Path("/logs/verifier/reward.txt").write_text(str(result["reward"]) + "\n")
print(json.dumps(result, ensure_ascii=False))
PY
