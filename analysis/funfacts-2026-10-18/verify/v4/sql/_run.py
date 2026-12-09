# Run a multi-statement .sql file read-only against the snapshot. Usage: _run.py file.sql
import sys, duckdb, pandas as pd
pd.set_option("display.width", 250); pd.set_option("display.max_columns", 40); pd.set_option("display.max_rows", 200); pd.set_option("display.max_colwidth", 90)
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET TimeZone='UTC'"); con.execute("SET memory_limit='3GB'")
txt = open(sys.argv[1], encoding="utf-8").read()
for stmt in [s.strip() for s in txt.split(";\n") if s.strip() and not all(l.strip().startswith("--") or not l.strip() for l in s.strip().splitlines())]:
    print("----", stmt.splitlines()[0][:100])
    r = con.execute(stmt)
    try:
        print(r.df().to_string())
    except Exception as e:
        print("ERR", repr(e)[:300])
