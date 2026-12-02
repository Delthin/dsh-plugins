import argparse
import json
from pathlib import Path
from procurement.plans import PlanBuilder

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", default="fixtures")
    parser.add_argument("--plans", default="proposal,approval,supplier")
    parser.add_argument("--output", default="out")
    args = parser.parse_args()
    builder = PlanBuilder(args.input)
    out = Path(args.output)
    out.mkdir(parents=True, exist_ok=True)
    for name in args.plans.split(","):
        result = builder.build(name)
        (out / (name + ".json")).write_text(json.dumps(result, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
