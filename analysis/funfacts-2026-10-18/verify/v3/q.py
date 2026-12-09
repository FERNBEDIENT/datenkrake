import sys, duckdb, pandas as pd
import io; sys_ = __import__("sys"); sys_.stdout.reconfigure(encoding="utf-8")
pd.set_option('display.width', 250); pd.set_option('display.max_columns', 30); pd.set_option('display.max_rows', 200); pd.set_option('display.max_colwidth', 80)
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET TimeZone='UTC'"); con.execute("SET memory_limit='3GB'")
src = open(sys.argv[1], encoding='utf-8').read() if len(sys.argv) > 1 else sys.stdin.read()
stmts = [s.strip() for s in src.split(';\n') if s.strip() and not all(l.strip().startswith('--') or not l.strip() for l in s.strip().splitlines())]
for s in stmts:
    r = con.execute(s)
    try:
        df = r.df()
        print(df.to_string()); print()
    except Exception as e:
        pass
