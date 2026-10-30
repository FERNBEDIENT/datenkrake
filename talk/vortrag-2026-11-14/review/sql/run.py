"""Run review SQL files against the snapshot, read-only.

Usage, from the repo root:
  .venv-analysis/Scripts/python.exe talk/vortrag-2026-11-14/review/sql/run.py talk/vortrag-2026-11-14/review/sql/<file>.sql [more.sql ...]

Every file is run after _basis.sql (session TimeZone UTC, temp views for the 39 visible
channels). Each statement's result is printed; statements whose text starts with
"-- quiet" are run without printing. Set ROWS=<n> to change the row limit (default 80).
"""
import os
import sys
from pathlib import Path

import duckdb

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[3]
DB = REPO / "data" / "csv-2026-10-30" / "datenkrake.duckdb"
ROWS = int(os.environ.get("ROWS", "80"))


def run_file(con, path, show=True):
    sql = Path(path).read_text(encoding="utf-8")
    for stmt in con.extract_statements(sql):
        text = stmt.query.strip()
        if not text:
            continue
        # "-- quiet" may follow the file's header comment, so look at every leading comment line
        lead = []
        for line in text.splitlines():
            if not line.strip().startswith("--"):
                break
            lead.append(line.strip())
        quiet = not show or any(line.startswith("-- quiet") for line in lead)
        res = con.execute(text)
        if quiet or res.description is None:
            continue
        cols = [d[0] for d in res.description]
        rows = res.fetchmany(ROWS + 1)
        head = text.splitlines()[0][:110]
        print(f"\n### {head}")
        print(" | ".join(cols))
        for r in rows[:ROWS]:
            print(" | ".join("" if v is None else str(v) for v in r))
        if len(rows) > ROWS:
            print(f"... (more than {ROWS} rows)")


def main():
    con = duckdb.connect(str(DB), read_only=True)
    os.chdir(REPO)
    run_file(con, HERE / "_basis.sql", show=False)
    for p in sys.argv[1:]:
        print(f"\n========== {p}")
        run_file(con, p)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
