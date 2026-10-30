"""Shared setup for the .py queries in this folder: opens the snapshot read-only with the
same settings and prelude as run_sql.py (snap, ch, v, vmax, subs_day).

Used as:  import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from _db import connect
"""
import pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
RUNNER_DIR = HERE.parent.parent  # talk/vortrag-2026-11-14/recherche-sponsoren
sys.path.insert(0, str(RUNNER_DIR))
import run_sql  # noqa: E402

import duckdb  # noqa: E402

SNAP = pathlib.Path("data/csv-2026-10-30b")


def connect(snap=SNAP):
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
