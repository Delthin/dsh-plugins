import csv
import json
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path
from create_db import build

HERE = Path(__file__).resolve().parent
FIELDS = ["month", "paid_orders", "gross_cents", "refund_cents", "net_cents"]

def dump(database):
    with sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True) as connection:
        return list(connection.iterdump())

def grade(submission):
    original = (HERE / "original.json").read_bytes()
    assert (submission / "input/source.json").read_bytes() == original, "Original records were changed"
    cases = [
        ("bundled", json.loads(original), [["2026-01", 2, 3000, 300, 2700], ["2026-02", 1, 500, 200, 300], ["2026-03", 0, 0, 900, -900]]),
        ("multiple-refunds-and-year-boundary", {
            "orders": [[10, "2025-12-31", "paid", 101], [11, "2025-12-15", "paid", 299], [12, "2026-01-01", "paid", 999], [13, "2025-12-20", "cancelled", 50]],
            "refunds": [[101, 10, "2026-01-02", 40], [102, 10, "2026-01-03", 61], [103, 11, "2025-12-20", 99], [104, 13, "2026-01-01", 10]],
        }, [["2025-12", 2, 400, 99, 301], ["2026-01", 1, 999, 101, 898]]),
        ("cancelled-only", {"orders": [[1, "2024-01-01", "cancelled", 100]], "refunds": [[1, 1, "2024-02-01", 50]]}, []),
        ("empty", {"orders": [], "refunds": []}, []),
    ]
    query = submission / "query.sql"
    with tempfile.TemporaryDirectory(prefix="sql-verifier-") as temporary:
        root = Path(temporary)
        for name, data, expected in cases:
            database = root / (name + ".sqlite")
            build(data, database)
            before = database.read_bytes()
            if name == "bundled":
                assert dump(submission / "input/orders.sqlite") == dump(database), "Original database was changed"
            output = root / (name + ".csv")
            result = subprocess.run([sys.executable, str(HERE / "report.py"), "--database", str(database), "--query", str(query), "--output", str(output)], capture_output=True, text=True, timeout=10)
            assert result.returncode == 0, f"{name}: SQL failed: {result.stderr[-1000:]}"
            assert database.read_bytes() == before, f"{name}: database was modified"
            with output.open(newline="", encoding="utf-8") as stream:
                actual = list(csv.reader(stream))
            assert actual == [FIELDS, *[[str(value) for value in row] for row in expected]], f"{name}: incorrect monthly revenue, refund attribution or integer totals"
    return {"reward": 1, "checks": [case[0] for case in cases] + ["source-preservation"]}

if __name__ == "__main__":
    try:
        result = grade(Path(sys.argv[1]))
    except (AssertionError, OSError, ValueError, KeyError, TypeError, sqlite3.Error, subprocess.SubprocessError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result, ensure_ascii=False))
