# M124: rows per exported table (DuckDB) and CSV bytes per file
import duckdb, os, glob, sys
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
tot_r = tot_b = 0; out = []
for f in sorted(glob.glob("data/csv-2026-10-18/*.csv")):
    t = os.path.basename(f)[:-4]; b = os.path.getsize(f)
    try: r = con.execute(f'select count(*) from "{t}"').fetchone()[0]
    except Exception: r = None
    out.append((t, r, b)); tot_b += b; tot_r += r or 0
for t, r, b in sorted(out, key=lambda x: -x[2]): print(f"{t:28s} {r!s:>9} {b:>11} {100*b/tot_b:5.1f}% {100*(r or 0)/tot_r:5.1f}%")
print("files", len(out), "rows", tot_r, "bytes", tot_b)
