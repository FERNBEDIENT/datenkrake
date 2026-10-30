"""Shared setup for the .py queries in this folder (not run on its own).

Opens <snapshot>/datenkrake.duckdb read-only with the same settings and prelude as
recherche-sponsoren/run_sql.py, so `ch`, `v`, `vmax`, `snap` exist. Snapshot path is the first
command-line argument (default data/csv-2026-10-30b). Run every script from the repo root.
"""
import pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
RUNNER_DIR = HERE.parent.parent  # talk/vortrag-2026-11-14/recherche-sponsoren
sys.path.insert(0, str(RUNNER_DIR))

import duckdb  # noqa: E402
import run_sql  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")  # -I ignores PYTHONIOENCODING


def connect(snapshot=None):
    snap = pathlib.Path(snapshot or (sys.argv[1] if len(sys.argv) > 1 else "data/csv-2026-10-30b"))
    ts = run_sql.snapshot_ts(snap)
    con = duckdb.connect(str(snap / "datenkrake.duckdb"), read_only=True)
    con.execute("SET memory_limit='2GB'")
    con.execute("SET threads=4")
    prelude = (run_sql.SCRIPTS / "sql" / "_prelude.sql").read_text(encoding="utf-8")
    prelude = prelude.replace("{SNAPSHOT_UTC}", ts.strftime("%Y-%m-%d %H:%M:%S")).replace(
        "{KEYS_CSV}", (run_sql.SCRIPTS / "channel_keys.csv").as_posix())
    for st in run_sql.statements(prelude):
        con.execute(st)
    return con
