"""Run a DuckDB .sql file from sql/ against the snapshot, read-only.

Usage (from the repo root):
  .venv-analysis/Scripts/python.exe talk/vortrag-2026-11-14/kandidaten/szene/run.py <file.sql> [duckdb path]

Statements are separated by ';' at the end of a line. Every SELECT result is printed.
"""
import sys
import duckdb
import pandas as pd

sys.stdout.reconfigure(encoding="utf-8")
db = sys.argv[2] if len(sys.argv) > 2 else "data/csv-2026-10-30/datenkrake.duckdb"
con = duckdb.connect(db, read_only=True)
con.execute("SET TimeZone='UTC'")
sql = open(sys.argv[1], encoding="utf-8").read()
pd.set_option("display.width", 250)
pd.set_option("display.max_columns", 40)
pd.set_option("display.max_rows", 500)
pd.set_option("display.max_colwidth", 100)
for s in sql.split(";\n"):
    lines = [l for l in s.splitlines() if l.strip() and not l.strip().startswith("--")]
    if not lines:
        continue
    r = con.execute(s)
    if r.description is None:
        continue
    df = r.df()
    if list(df.columns) == ["Count"]:
        continue
    print(df.to_string())
    print("-- rows:", len(df))
    print()
