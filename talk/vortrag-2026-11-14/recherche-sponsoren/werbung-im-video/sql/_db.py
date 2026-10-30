"""Helper for the .py files in this folder: open the snapshot like run_sql.py does (read-only,
2 GB, 4 threads, prelude with ch/v/vmax) and optionally run the phrase scan block from
02_phrase_positions.sql (between the '---- phrase scan' and '---- end of phrase scan' lines)."""
import datetime as dt, pathlib, re, sys

import duckdb

HERE = pathlib.Path(__file__).resolve().parent
SCRIPTS = HERE.parents[2] / "scripts"


def _statements(text):
    out, buf, quote = [], [], False
    for line in text.splitlines():
        s = line.strip()
        if not buf and s.startswith("--"):
            continue
        buf.append(line)
        quote ^= line.count("'") % 2 == 1
        if not quote and s.endswith(";"):
            out.append("\n".join(buf))
            buf = []
    if "".join(buf).strip():
        out.append("\n".join(buf))
    return out


def connect(snapshot, scan=False):
    snap = pathlib.Path(snapshot)
    txt = (snap / "EXPORT.txt").read_text(encoding="utf-8")
    ts = dt.datetime.fromisoformat(re.search(r"export started \(DB clock, UTC\): (\S+)", txt).group(1)).astimezone(dt.timezone.utc)
    con = duckdb.connect(str(snap / "datenkrake.duckdb"), read_only=True)
    con.execute("SET memory_limit='2GB'")
    con.execute("SET threads=4")
    prelude = (SCRIPTS / "sql" / "_prelude.sql").read_text(encoding="utf-8")
    prelude = prelude.replace("{SNAPSHOT_UTC}", ts.strftime("%Y-%m-%d %H:%M:%S")).replace(
        "{KEYS_CSV}", (SCRIPTS / "channel_keys.csv").as_posix())
    for st in _statements(prelude):
        con.execute(st)
    if scan:
        src = (HERE / "02_phrase_positions.sql").read_text(encoding="utf-8")
        block = src.split("-- ---- phrase scan")[1].split("-- ---- end of phrase scan")[0]
        for st in _statements(block.split("\n", 1)[1]):
            con.execute(st)
    sys.stdout.reconfigure(encoding="utf-8")
    return con
