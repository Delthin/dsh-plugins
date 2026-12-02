import argparse
import csv
import sqlite3
from pathlib import Path

def report(database, query, output):
    with sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True) as connection:
        cursor = connection.execute(query.read_text(encoding="utf-8"))
        headers = [column[0] for column in cursor.description]
        rows = cursor.fetchall()
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("w", newline="", encoding="utf-8") as stream:
        writer = csv.writer(stream)
        writer.writerow(headers)
        writer.writerows(rows)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--database", type=Path, required=True)
    parser.add_argument("--query", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    report(args.database, args.query, args.output)
