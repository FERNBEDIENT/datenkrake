# Runs every .sql file in sql/ against the snapshot (read-only) and prints each statement's result.
# Usage from repo root: .venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/K-network/run_sql.py [pattern]
import pathlib
import sys

import duckdb

sys.stdout.reconfigure(encoding="utf-8")
here = pathlib.Path(__file__).parent / "sql"
pat = sys.argv[1] if len(sys.argv) > 1 else ""
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.sql("SET memory_limit='3GB'")
for f in sorted(here.glob("*.sql")):
    if pat not in f.name:
        continue
    print("=" * 10, f.name)
    text = f.read_text(encoding="utf-8")
    body = "\n".join(l for l in text.splitlines() if not l.strip().startswith("--"))
    for stmt in [s.strip() for s in body.split(";") if s.strip()]:
        r = con.sql(stmt)
        if r is not None:
            print(r.df().to_string(max_colwidth=90))
