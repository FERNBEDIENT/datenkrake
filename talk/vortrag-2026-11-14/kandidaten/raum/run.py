# Runs DuckDB .sql files against the 2026-10-30 snapshot, read-only.
# Every file is run after sql/00_room.sql (temp tables room and vis).
# Usage, from the repo root:
#   .venv-analysis/Scripts/python.exe talk/vortrag-2026-11-14/kandidaten/raum/run.py talk/vortrag-2026-11-14/kandidaten/raum/sql/<file>.sql
import duckdb, sys, re, os, pandas as pd
pd.set_option('display.width', 250); pd.set_option('display.max_columns', 40)
pd.set_option('display.max_colwidth', 80); pd.set_option('display.max_rows', 500)
here = os.path.dirname(os.path.abspath(__file__))
con = duckdb.connect("data/csv-2026-10-30/datenkrake.duckdb", read_only=True)
con.execute("SET memory_limit='8GB'")
def statements(text):
    for p in re.split(r';[ \t]*(?:\r?\n|$)', text):
        body = '\n'.join(l for l in p.splitlines() if not l.strip().startswith('--')).strip()
        if body:
            yield body
def run(path, show=True):
    for st in statements(open(path, encoding='utf-8').read()):
        r = con.execute(st)
        if show and st.lstrip().upper().startswith(('SELECT', 'WITH', 'FROM')):
            print(r.df().to_string()); print('---')
run(os.path.join(here, 'sql', '00_room.sql'), show=False)
for f in sys.argv[1:]:
    print('=====', f)
    run(f)
