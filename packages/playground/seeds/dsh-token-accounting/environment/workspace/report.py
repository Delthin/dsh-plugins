import json
import sys
from pathlib import Path

from usage import summarize


def main(source, output):
    events = [json.loads(row) for row in Path(source).read_text().splitlines()]
    result = summarize(events)
    Path(output).write_text(json.dumps(result) + "\n")


if __name__ == "__main__":
    main(*sys.argv[1:])
