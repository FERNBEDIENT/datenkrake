# Runs every sql/*.sql (or the ones named on the command line) against the snapshot, read-only.
# usage (repo root): .venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/N-records/run.py [pattern]
import duckdb, sys, glob, os, pandas as pd, time
pd.set_option('display.width', 250); pd.set_option('display.max_columns', 30); pd.set_option('display.max_colwidth', 60)
here = os.path.dirname(os.path.abspath(__file__))
c = duckdb.connect('data/csv-2026-10-18/datenkrake.duckdb', read_only=True)
c.execute("SET memory_limit='3GB'")
pat = sys.argv[1] if len(sys.argv) > 1 else '*'
for f in sorted(glob.glob(os.path.join(here, 'sql', pat + '.sql'))):
    t = time.time()
    print('=====', os.path.basename(f))
    try:
        print(c.execute(open(f, encoding='utf-8').read()).df().to_string())
    except Exception as e:
        print('ERROR', e)
    print(f'({time.time()-t:.1f}s)')
