import json
import sqlite3
import sys
from pathlib import Path

def build(data, database):
    with sqlite3.connect(database) as connection:
        connection.executescript("CREATE TABLE orders (id INTEGER PRIMARY KEY, paid_at TEXT NOT NULL, status TEXT NOT NULL, amount_cents INTEGER NOT NULL); CREATE TABLE refunds (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id), refunded_at TEXT NOT NULL, amount_cents INTEGER NOT NULL);")
        connection.executemany("INSERT INTO orders VALUES (?, ?, ?, ?)", data["orders"])
        connection.executemany("INSERT INTO refunds VALUES (?, ?, ?, ?)", data["refunds"])

if __name__ == "__main__":
    build(json.loads(Path(sys.argv[1]).read_text()), sys.argv[2])
