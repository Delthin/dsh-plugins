import argparse
import csv
import json
import re
from datetime import datetime
from decimal import Decimal
from pathlib import Path

FIELDS = ["order_id", "updated_at", "customer", "amount", "status"]

def clean(source, output):
    with source.open(newline="", encoding="utf-8") as stream:
        rows = list(csv.DictReader(stream))
    latest = {}
    invalid = 0
    for raw in rows:
        row = {key: raw[key].strip() for key in FIELDS}
        try:
            if not row["order_id"] or not row["customer"]:
                raise ValueError("Missing identity")
            if row["status"] not in ("paid", "cancelled"):
                raise ValueError("Unknown status")
            if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z", row["updated_at"]):
                raise ValueError("Invalid timestamp")
            datetime.strptime(row["updated_at"], "%Y-%m-%dT%H:%M:%SZ")
            if not re.fullmatch(r"[0-9]{1,9}(?:[.][0-9]{1,2})?", row["amount"]):
                raise ValueError("Invalid amount")
            row["amount"] = format(Decimal(row["amount"]), ".2f")
        except ValueError:
            invalid += 1
            continue
        previous = latest.get(row["order_id"])
        if previous is None or row["updated_at"] >= previous["updated_at"]:
            latest[row["order_id"]] = row
    cleaned = [latest[key] for key in sorted(latest)]
    output.mkdir(parents=True, exist_ok=True)
    with (output / "cleaned.csv").open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(cleaned)
    summary = {"input_rows": len(rows), "invalid_rows": invalid,
               "duplicate_rows": len(rows) - invalid - len(cleaned), "output_rows": len(cleaned),
               "paid_total": format(sum((Decimal(row["amount"]) for row in cleaned if row["status"] == "paid"), Decimal(0)), ".2f")}
    (output / "summary.json").write_text(json.dumps(summary, ensure_ascii=False), encoding="utf-8")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    clean(args.input, args.output)
