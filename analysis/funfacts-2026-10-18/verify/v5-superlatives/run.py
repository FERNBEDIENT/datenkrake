# Runs verify/v5-superlatives/sql/*.sql read-only. Each file may hold several
# statements separated by a line with only ';'. Usage (repo root):
#   .venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/verify/v5-superlatives/run.py [pattern]
import duckdb, sys, glob, os, pandas as pd
pd.set_option('display.width', 250); pd.set_option('display.max_columns', 30); pd.set_option('display.max_colwidth', 70)
here = os.path.dirname(os.path.abspath(__file__))
c = duckdb.connect('data/csv-2026-10-18/datenkrake.duckdb', read_only=True)
c.execute("SET memory_limit='3GB'"); c.execute("SET TimeZone='UTC'")
pat = sys.argv[1] if len(sys.argv) > 1 else '*'
for f in sorted(glob.glob(os.path.join(here, 'sql', pat + '.sql'))):
    print('=====', os.path.basename(f))
    for q in open(f, encoding='utf-8').read().split('\n;\n'):
        if not q.strip(): continue
        try: print(c.execute(q).df().to_string()); print()
        except Exception as e: print('ERROR', e)
