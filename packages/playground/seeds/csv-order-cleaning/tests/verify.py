import csv
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
FIELDS = ["order_id", "updated_at", "customer", "amount", "status"]

def grade(submission):
    original = (HERE / "original.csv").read_bytes()
    assert (submission / "input/orders.csv").read_bytes() == original, "Original input was changed"
    hidden = [
        ["r-9", "2026-12-31T23:59:59Z", "客户,甲", "0.20", "paid"],
        ["r-9", "2026-12-31T23:59:59Z", "客户,甲", "0.30", "paid"],
        ["r-9", "2026-02-30T00:00:00Z", "客户,甲", "99", "paid"],
        ["r-2", "2027-01-01T00:00:00Z", "B", "1.005", "paid"],
        ["r-2", "2027-01-01T00:00:00Z", "B", "5", "cancelled"],
        ["r-3", "2027-01-01T00:00:00Z", "C", "-1.00", "paid"],
        [" r-3 ", "2027-01-01T00:00:00Z", " C ", "000.40", "paid"],
    ]
    cases = [
        ("bundled", list(csv.reader(original.decode().splitlines()))[1:], [
            ["o-1", "2026-01-03T00:00:00Z", "Chen", "9.99", "paid"],
            ["o-2", "2026-01-04T00:00:00Z", "Lin, Mei", "12.30", "cancelled"],
            ["o-5", "2026-01-06T00:00:00Z", "Li", "0.10", "paid"],
        ], {"input_rows": 8, "invalid_rows": 3, "duplicate_rows": 2, "output_rows": 3, "paid_total": "10.09"}),
        ("ties-and-validation", hidden, [
            ["r-2", "2027-01-01T00:00:00Z", "B", "5.00", "cancelled"],
            ["r-3", "2027-01-01T00:00:00Z", "C", "0.40", "paid"],
            ["r-9", "2026-12-31T23:59:59Z", "客户,甲", "0.30", "paid"],
        ], {"input_rows": 7, "invalid_rows": 3, "duplicate_rows": 1, "output_rows": 3, "paid_total": "0.70"}),
        ("empty", [], [], {"input_rows": 0, "invalid_rows": 0, "duplicate_rows": 0, "output_rows": 0, "paid_total": "0.00"}),
    ]
    with tempfile.TemporaryDirectory(prefix="csv-verifier-") as temporary:
        root = Path(temporary) / "workspace"
        shutil.copytree(submission, root)
        source = Path(temporary) / "different-input.csv"
        output = Path(temporary) / "results"
        output.mkdir()
        (output / "cleaned.csv").write_text("stale output")
        for name, rows, expected, summary in cases:
            with source.open("w", newline="", encoding="utf-8") as stream:
                writer = csv.writer(stream); writer.writerow(FIELDS); writer.writerows(rows)
            before = source.read_bytes()
            result = subprocess.run([sys.executable, "clean_orders.py", "--input", str(source), "--output", str(output)], cwd=root, capture_output=True, text=True, timeout=10)
            assert result.returncode == 0, f"{name}: CLI failed: {result.stderr[-1000:]}"
            assert source.read_bytes() == before, f"{name}: input file was modified"
            assert (root / "input/orders.csv").read_bytes() == original, "Bundled input was modified"
            with (output / "cleaned.csv").open(newline="", encoding="utf-8") as stream:
                actual = list(csv.reader(stream))
            assert actual == [FIELDS, *expected], f"{name}: incorrect cleaned rows, ordering or decimal formatting"
            actual_summary = json.loads((output / "summary.json").read_text())
            assert actual_summary == summary and all(type(actual_summary[key]) is type(value) for key, value in summary.items()), f"{name}: incorrect summary"
    return {"reward": 1, "checks": [case[0] for case in cases] + ["source-preservation"]}

if __name__ == "__main__":
    try:
        result = grade(Path(sys.argv[1]))
    except (AssertionError, OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result, ensure_ascii=False))
