"""Run a research query against a snapshot, with the deck's prelude (snap, ch, v, vmax, subs_day).

    .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b path/to/query.sql
    ... --limit 50        print at most 50 rows per result (default 40)
    ... --csv out.csv     also write the last result to a CSV file

Opens <snapshot>/datenkrake.duckdb read-only with memory_limit 2GB and 4 threads (several
agents share the machine). The prelude is talk/vortrag-2026-11-14/scripts/sql/_prelude.sql with
{SNAPSHOT_UTC} from the export stamp in <snapshot>/EXPORT.txt and {KEYS_CSV} from
scripts/channel_keys.csv, so `ch` holds exactly the 39 kiosk channels and `v` their videos.

Statements in the query file end with ';' at the end of a line. Every statement that returns
rows is printed. Run from the repo root.
"""
import argparse, csv, datetime as dt, pathlib, re, sys

import duckdb

HERE = pathlib.Path(__file__).resolve().parent
SCRIPTS = HERE.parent / "scripts"


def snapshot_ts(snap):
    txt = (snap / "EXPORT.txt").read_text(encoding="utf-8")
    m = re.search(r"export started \(DB clock, UTC\): (\S+)", txt)
    if not m:
        sys.exit("EXPORT.txt has no export timestamp")
    return dt.datetime.fromisoformat(m.group(1)).astimezone(dt.timezone.utc)


def scan(line, quote):
    """Walk one line: toggle on quotes, stop at a -- comment outside a string.
    Returns (quote state at the end of the line, code part of the line)."""
    i = 0
    while i < len(line):
        c = line[i]
        if c == "'":
            quote = not quote
        elif not quote and line.startswith("--", i):
            return quote, line[:i]
        i += 1
    return quote, line


def statements(text):
    out, buf, quote = [], [], False
    for line in text.splitlines():
        s = line.strip()
        if not buf and s.startswith("--"):
            continue
        buf.append(line)
        quote, code = scan(line, quote)
        if not quote and code.strip().endswith(";"):
            out.append("\n".join(buf))
            buf = []
    if "".join(buf).strip():
        out.append("\n".join(buf))
    return out


def show(cur, limit):
    cols = [d[0] for d in cur.description]
    rows = cur.fetchall()
    print(" | ".join(cols))
    for r in rows[:limit]:
        print(" | ".join("" if x is None else str(x) for x in r))
    if len(rows) > limit:
        print(f"... {len(rows) - limit} more rows ({len(rows)} total)")
    print()
    return cols, rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("snapshot")
    ap.add_argument("sql")
    ap.add_argument("--limit", type=int, default=40)
    ap.add_argument("--csv")
    a = ap.parse_args()
    # the Windows console is cp1252; emoji in titles would stop the output
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    snap = pathlib.Path(a.snapshot)
    ts = snapshot_ts(snap)
    con = duckdb.connect(str(snap / "datenkrake.duckdb"), read_only=True)
    con.execute("SET memory_limit='2GB'")
    con.execute("SET threads=4")
    prelude = (SCRIPTS / "sql" / "_prelude.sql").read_text(encoding="utf-8")
    prelude = prelude.replace("{SNAPSHOT_UTC}", ts.strftime("%Y-%m-%d %H:%M:%S")).replace(
        "{KEYS_CSV}", (SCRIPTS / "channel_keys.csv").as_posix())
    for st in statements(prelude):
        con.execute(st)
    print(f"-- snapshot {snap.name}, export {ts:%Y-%m-%d %H:%M:%S} UTC, "
          f"{con.execute('select count(*) from ch').fetchone()[0]} kiosk channels\n")
    last = None
    for st in statements(pathlib.Path(a.sql).read_text(encoding="utf-8")):
        cur = con.execute(st)
        if cur.description:
            last = show(cur, a.limit)
    if a.csv and last:
        with open(a.csv, "w", encoding="utf-8", newline="") as f:
            w = csv.writer(f)
            w.writerow(last[0])
            w.writerows(last[1])


if __name__ == "__main__":
    main()
