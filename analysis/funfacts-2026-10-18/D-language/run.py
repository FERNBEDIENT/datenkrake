import duckdb,sys,pandas as pd
pd.set_option('display.width',250);pd.set_option('display.max_columns',30);pd.set_option('display.max_colwidth',90);pd.set_option('display.max_rows',200)
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb",read_only=True)
con.execute("SET memory_limit='3GB'")
for f in sys.argv[1:]:
    print('=====',f)
    for st in [s for s in open(f,encoding='utf-8').read().split(';') if s.strip() and not all(l.strip().startswith('--') or not l.strip() for l in s.splitlines())]:
        print(con.execute(st).df().to_string()); print('---')
