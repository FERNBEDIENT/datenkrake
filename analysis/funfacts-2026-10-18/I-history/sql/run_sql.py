# Runner: .venv-analysis/Scripts/python.exe <this> <file.sql>  (read-only DuckDB, from repo root)
import duckdb, sys
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
con.execute("SET memory_limit='3GB'")
import pandas as pd
pd.set_option('display.width', 250); pd.set_option('display.max_columns', 30); pd.set_option('display.max_colwidth', 70); pd.set_option('display.max_rows', 200)
sql = open(sys.argv[1], encoding='utf-8').read()
for stmt in [s for s in sql.split(';') if s.strip()]:
    try:
        print(con.execute(stmt).df().to_string())
    except Exception as e: print("ERR", e)
    print('---')
