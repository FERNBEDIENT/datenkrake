"""Export every table of the open schema to CSV with one psycopg connection.

Timestamps are written as UTC with six fractional digits so that nothing has
to guess a format later (Postgres' CSV trims trailing zeros otherwise).
"""
import sys, time, pathlib
import psycopg

URL = "postgresql://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake"
OUT = pathlib.Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)

with psycopg.connect(URL, autocommit=True) as conn:
    cur = conn.cursor()
    cur.execute("set statement_timeout = '55s'")
    ts = cur.execute("select now()").fetchone()[0]
    (OUT / "EXPORT.txt").write_text(
        f"export started (DB clock, UTC): {ts.isoformat()}\n"
        "source: postgresql://open@open.datenkrake.gastspiel.rath.li:5432/datenkrake, schema open\n"
        "timestamps in the CSVs: UTC, format YYYY-MM-DD HH24:MI:SS.US (always 6 fractional digits)\n"
        "NULL = empty field; jsonb columns are the raw JSON text\n", encoding="utf-8")
    cols = cur.execute(
        "select table_name, column_name, data_type from information_schema.columns "
        "where table_schema='open' order by table_name, ordinal_position").fetchall()
    tables = {}
    for t, c, d in cols:
        tables.setdefault(t, []).append((c, d))
    log = open(OUT / "EXPORT.txt", "a", encoding="utf-8")
    for t, cs in tables.items():
        sel = ", ".join(
            f"to_char({c} at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS.US') as {c}"
            if d == "timestamp with time zone" else c for c, d in cs)
        # big tables: no statement timeout trouble because COPY streams; still set generous
        cur.execute("set statement_timeout = '0'")
        t0 = time.time()
        n = 0
        with open(OUT / f"{t}.csv", "wb") as f, cur.copy(
                f"copy (select {sel} from {t}) to stdout with csv header") as cp:
            for chunk in cp:
                f.write(chunk)
                n += bytes(chunk).count(b"\n")
        msg = f"{t}: ~{n-1} rows, {(OUT / f'{t}.csv').stat().st_size/1e6:.1f} MB, {time.time()-t0:.0f}s"
        print(msg, flush=True)
        log.write(msg + "\n"); log.flush()
    ts2 = cur.execute("select now()").fetchone()[0]
    log.write(f"export finished (DB clock, UTC): {ts2.isoformat()}\n")
