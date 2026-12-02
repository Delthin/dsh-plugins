import copy
import json
from decimal import Decimal
from pathlib import Path

class PlanBuilder:
    def __init__(self, input_dir):
        root = Path(input_dir)
        original = json.loads((root / "original.json").read_text())
        offers = json.loads((root / "offers.json").read_text())
        self.currency = original["currency"]
        self.base = {row["item_id"]: row for row in original["items"]}
        self.offers = {row["item_id"]: row for row in offers["items"]}
        self.plans = json.loads((root / "plans.json").read_text())

    def build(self, name):
        spec = self.plans[name]
        rows = copy.deepcopy(self.base)
        selected = list(rows) if spec["include"] == "*" else spec["include"]
        for key in list(rows):
            if key not in selected:
                del rows[key]
        for key in selected:
            if key not in rows:
                continue
            row = rows[key]
            channel = "supplier" if key in spec["supplier"] else "retail"
            if channel == "supplier":
                offer = self.offers[key]
                for field in ("product", "sku", "unit_price"):
                    row[field] = offer[field]
            row["channel"] = channel
            row["amount"] = format(Decimal(str(row["unit_price"])) * row["quantity"], ".2f")
        lines = list(rows.values())
        totals = {channel: sum((Decimal(row["amount"]) for row in lines if row["channel"] == channel), Decimal(0)) for channel in ("supplier", "retail")}
        totals["grand"] = totals["supplier"] + totals["retail"]
        return {"plan": name, "currency": self.currency, "lines": lines, "totals": {key: format(value, ".2f") for key, value in totals.items()}}
