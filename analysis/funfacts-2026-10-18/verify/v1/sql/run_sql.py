import sys, duckdb, pandas as pd
sys.stdout.reconfigure(encoding="utf-8")
pd.set_option('display.width', 250); pd.set_option('display.max_columns', 30); pd.set_option('display.max_rows', 200); pd.set_option('display.max_colwidth', 80)
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET memory_limit='3GB'"); con.execute("SET TimeZone='UTC'")
src = open(sys.argv[1], encoding='utf-8').read()
for stmt in [s.strip() for s in src.split(';')]:
    lines=[l for l in stmt.splitlines() if not l.strip().startswith('--')]
    if not '\n'.join(lines).strip(): continue
    print('>>>', '\n'.join(lines)[:120].replace('\n',' '))
    try:
        r = con.execute(stmt)
        if r.description: print(r.df().to_string())
    except Exception as e: print('ERR', e)
