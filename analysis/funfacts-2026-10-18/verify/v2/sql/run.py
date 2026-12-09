# usage: python run.py file.sql   (statements separated by ';' at line end; prints each result)
import sys, duckdb, pandas as pd
pd.set_option('display.width', 250); pd.set_option('display.max_columns', 40); pd.set_option('display.max_rows', 200); pd.set_option('display.max_colwidth', 70)
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET TimeZone='UTC'"); con.execute("SET memory_limit='3GB'")
sql = open(sys.argv[1], encoding='utf-8').read()
for st in [s.strip() for s in sql.split(';\n')]:
    if not st or all(l.strip().startswith('--') or not l.strip() for l in st.splitlines()): continue
    print('>>>', st.splitlines()[0][:100])
    try:
        r = con.execute(st)
        if r.description: print(r.df().to_string())
    except Exception as e: print('ERR', e)
