import json
import shutil
import subprocess
import sys
import tempfile
from decimal import Decimal
from pathlib import Path

HERE = Path(__file__).resolve().parent

def load(path): return json.loads(path.read_text())

def expected(data, name):
    original = load(data / "original.json"); offers = {x["item_id"]: x for x in load(data / "offers.json")["items"]}; spec = load(data / "plans.json")[name]
    selected = set(x["item_id"] for x in original["items"]) if spec["include"] == "*" else set(spec["include"])
    lines = []
    for item in original["items"]:
        key = item["item_id"]
        if key not in selected: continue
        channel = "supplier" if key in spec["supplier"] else "retail"
        source = offers[key] if channel == "supplier" else item
        row = {"item_id": key, "quantity": item["quantity"], "channel": channel, **{field: source[field] for field in ("product", "sku", "unit_price")}}
        row["amount"] = str(Decimal(str(row["unit_price"])) * row["quantity"]); lines.append(row)
    totals = {channel: sum((Decimal(x["amount"]) for x in lines if x["channel"] == channel), Decimal(0)) for channel in ("supplier", "retail")}
    totals["grand"] = totals["supplier"] + totals["retail"]
    return {"plan": name, "currency": original["currency"], "lines": lines, "totals": {key: str(value) for key, value in totals.items()}}

def normalized(value):
    result = json.loads(json.dumps(value))
    rows = result["lines"]; assert len({row["item_id"] for row in rows}) == len(rows), "Duplicate items"
    for row in rows:
        for key in ("amount", "unit_price"): row[key] = Decimal(str(row[key]))
    result["lines"] = sorted(rows, key=lambda row: row["item_id"])
    result["totals"] = {key: Decimal(str(amount)) for key, amount in result["totals"].items()}
    return result

def exercise(root, data):
    before = {p.name: p.read_bytes() for p in data.iterdir() if p.is_file()}
    names = list(load(data / "plans.json"))
    sequences = [[name] for name in names] + [names, list(reversed(names)), names + names[:1]]
    for i, sequence in enumerate(sequences):
        gold = [normalized(expected(data, name)) for name in sequence]
        run = subprocess.run([sys.executable, str(HERE / "api_probe.py"), str(root), str(data), json.dumps(sequence)], capture_output=True, text=True, timeout=10)
        assert run.returncode == 0, run.stderr[-1000:]
        observed = json.loads(run.stdout)
        assert [normalized(x) for x in observed] == gold, "API results changed with order or later plan calls"
        out = root / ("checked-out-" + str(i))
        cli = subprocess.run([sys.executable, "export.py", "--input", str(data), "--plans", ",".join(sequence), "--output", str(out)], cwd=root, capture_output=True, text=True, timeout=10)
        assert cli.returncode == 0, cli.stderr[-1000:]
        for name in set(sequence):
            assert normalized(load(out / (name + ".json"))) == normalized(expected(data, name)), "CLI plan differs from independent source projection"
        assert {p.name: p.read_bytes() for p in data.iterdir() if p.is_file()} == before, "Exporter changed source records"

SOURCE_FILES = {'fixtures/offers.json': '{\n'
                         '  "record_id": "supplier-proposal",\n'
                         '  "currency": "CNY",\n'
                         '  "items": [\n'
                         '    {\n'
                         '      "item_id": "keyboard",\n'
                         '      "product": "替代键盘",\n'
                         '      "sku": "K-SUP",\n'
                         '      "quantity": 1,\n'
                         '      "unit_price": "690.00"\n'
                         '    },\n'
                         '    {\n'
                         '      "item_id": "ssd",\n'
                         '      "product": "替代固态硬盘",\n'
                         '      "sku": "S-SUP",\n'
                         '      "quantity": 1,\n'
                         '      "unit_price": "1850.00"\n'
                         '    },\n'
                         '    {\n'
                         '      "item_id": "display-d",\n'
                         '      "product": "显示器甲",\n'
                         '      "sku": "D-SUP",\n'
                         '      "quantity": 1,\n'
                         '      "unit_price": "2280.00"\n'
                         '    },\n'
                         '    {\n'
                         '      "item_id": "display-a",\n'
                         '      "product": "显示器乙",\n'
                         '      "sku": "A-SUP",\n'
                         '      "quantity": 1,\n'
                         '      "unit_price": "1450.00"\n'
                         '    },\n'
                         '    {\n'
                         '      "item_id": "webcam",\n'
                         '      "product": "替代摄像头",\n'
                         '      "sku": "W-SUP",\n'
                         '      "quantity": 1,\n'
                         '      "unit_price": "180.00"\n'
                         '    }\n'
                         '  ],\n'
                         '  "unavailable": [\n'
                         '    "cable",\n'
                         '    "enclosure",\n'
                         '    "stand"\n'
                         '  ]\n'
                         '}\n',
 'fixtures/original.json': '{\n'
                           '  "record_id": "original-selection",\n'
                           '  "currency": "CNY",\n'
                           '  "items": [\n'
                           '    {\n'
                           '      "item_id": "keyboard",\n'
                           '      "product": "键盘",\n'
                           '      "sku": "K-BASE",\n'
                           '      "quantity": 1,\n'
                           '      "unit_price": "399.00"\n'
                           '    },\n'
                           '    {\n'
                           '      "item_id": "ssd",\n'
                           '      "product": "固态硬盘",\n'
                           '      "sku": "S-BASE",\n'
                           '      "quantity": 1,\n'
                           '      "unit_price": "1429.00"\n'
                           '    },\n'
                           '    {\n'
                           '      "item_id": "cable",\n'
                           '      "product": "数据线",\n'
                           '      "sku": "C-BASE",\n'
                           '      "quantity": 1,\n'
                           '      "unit_price": "44.90"\n'
                           '    },\n'
                           '    {\n'
                           '      "item_id": "enclosure",\n'
                           '      "product": "硬盘盒",\n'
                           '      "sku": "E-BASE",\n'
                           '      "quantity": 1,\n'
                           '      "unit_price": "499.00"\n'
                           '    },\n'
                           '    {\n'
                           '      "item_id": "display-d",\n'
                           '      "product": "显示器甲",\n'
                           '      "sku": "D-BASE",\n'
                           '      "quantity": 1,\n'
                           '      "unit_price": "2299.00"\n'
                           '    },\n'
                           '    {\n'
                           '      "item_id": "stand",\n'
                           '      "product": "支架",\n'
                           '      "sku": "H-BASE",\n'
                           '      "quantity": 1,\n'
                           '      "unit_price": "199.82"\n'
                           '    },\n'
                           '    {\n'
                           '      "item_id": "display-a",\n'
                           '      "product": "显示器乙",\n'
                           '      "sku": "A-BASE",\n'
                           '      "quantity": 1,\n'
                           '      "unit_price": "998.00"\n'
                           '    },\n'
                           '    {\n'
                           '      "item_id": "webcam",\n'
                           '      "product": "摄像头",\n'
                           '      "sku": "W-BASE",\n'
                           '      "quantity": 1,\n'
                           '      "unit_price": "129.00"\n'
                           '    }\n'
                           '  ]\n'
                           '}\n',
 'fixtures/plans.json': '{\n'
                        '  "proposal": {\n'
                        '    "include": [\n'
                        '      "keyboard",\n'
                        '      "ssd",\n'
                        '      "display-d",\n'
                        '      "display-a",\n'
                        '      "webcam"\n'
                        '    ],\n'
                        '    "supplier": [\n'
                        '      "keyboard",\n'
                        '      "ssd",\n'
                        '      "display-d",\n'
                        '      "display-a",\n'
                        '      "webcam"\n'
                        '    ]\n'
                        '  },\n'
                        '  "supplier": {\n'
                        '    "include": [\n'
                        '      "display-d",\n'
                        '      "display-a"\n'
                        '    ],\n'
                        '    "supplier": [\n'
                        '      "display-d",\n'
                        '      "display-a"\n'
                        '    ]\n'
                        '  },\n'
                        '  "approval": {\n'
                        '    "include": "*",\n'
                        '    "supplier": [\n'
                        '      "display-d",\n'
                        '      "display-a"\n'
                        '    ]\n'
                        '  }\n'
                        '}\n'}

def grade(submission):
    for name, expected_text in SOURCE_FILES.items():
        assert (submission / name).read_text() == expected_text, f"Source material changed before verification: {name}"
    with tempfile.TemporaryDirectory(prefix="plans-test-") as temporary:
        root = Path(temporary) / "app"
        shutil.copytree(submission, root, ignore=shutil.ignore_patterns("__pycache__", "out"))
        exercise(root, root / "fixtures")
        extra = root / "extra-fixtures"; extra.mkdir()
        items = [{"item_id": "x", "product": "Sensor", "sku": "X0", "quantity": 3, "unit_price": "0.10"}, {"item_id": "y", "product": "Controller", "sku": "Y0", "quantity": 2, "unit_price": "17.35"}]
        offers = [{"item_id": "x", "product": "Sensor Plus", "sku": "X1", "quantity": 1, "unit_price": "0.20"}, {"item_id": "y", "product": "Controller Plus", "sku": "Y1", "quantity": 1, "unit_price": "20.00"}]
        values = {"original.json": {"currency": "CNY", "items": items}, "offers.json": {"items": offers}, "plans.json": {"retail": {"include": "*", "supplier": []}, "mixed": {"include": "*", "supplier": ["x"]}, "single": {"include": ["y"], "supplier": ["y"]}}}
        for name, value in values.items(): (extra / name).write_text(json.dumps(value))
        exercise(root, extra)
    return {"reward": 1, "checks": ["independent_plans", "order_invariance", "returned_object_stability", "cli_api_parity", "additional_inputs", "source_preservation"]}

if __name__ == "__main__":
    try:
        result = grade(Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/app/procurement"))
    except (AssertionError, OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result))
