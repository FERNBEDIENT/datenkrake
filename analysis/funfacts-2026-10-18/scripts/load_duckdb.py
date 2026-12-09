"""Load the CSV snapshot into one DuckDB file with explicit types.

Timestamps were exported as UTC 'YYYY-MM-DD HH:MM:SS.ffffff' and are parsed
with that exact format into TIMESTAMP (naive, UTC). jsonb columns become JSON.
"""
import sys, csv, pathlib, duckdb

SRC = pathlib.Path(sys.argv[1])
DB = SRC / "datenkrake.duckdb"
if DB.exists():
    DB.unlink()
con = duckdb.connect(str(DB))
con.execute("INSTALL json; LOAD json;")
con.execute("SET TimeZone='UTC'")

TYPES = {"text": "VARCHAR", "timestamp with time zone": "TIMESTAMP", "bigint": "BIGINT",
         "integer": "INTEGER", "boolean": "BOOLEAN", "jsonb": "VARCHAR"}
tables = {}
for t, c, d in csv.reader(open(SRC / "columns.csv", encoding="utf-8")):
    tables.setdefault(t, []).append((c, d))

for t, cols in tables.items():
    types = "{" + ", ".join(f"'{c}': '{TYPES[d]}'" for c, d in cols) + "}"
    sel = ", ".join(f"CAST({c} AS JSON) AS {c}" if d == "jsonb" else c for c, d in cols)
    con.execute(f"""
        CREATE TABLE {t} AS
        SELECT {sel} FROM read_csv('{(SRC / (t + '.csv')).as_posix()}', header=true,
            types={types}, timestampformat='%Y-%m-%d %H:%M:%S.%f',
            nullstr='', allow_quoted_nulls=false, max_line_size=200000000,
            quote='"', escape='"', delim=',')
    """)
    n = con.execute(f"SELECT count(*) FROM {t}").fetchone()[0]
    print(f"{t}: {n} rows", flush=True)

# sanity: no NULL timestamps that were non-empty in the CSV
for t, cols in tables.items():
    for c, d in cols:
        if d == "timestamp with time zone":
            csvnull = con.execute(f"""SELECT count(*) FROM read_csv('{(SRC / (t + '.csv')).as_posix()}',
                header=true, all_varchar=true, max_line_size=200000000) WHERE {c} IS NULL OR {c}=''""").fetchone()[0]
            dbnull = con.execute(f"SELECT count(*) FROM {t} WHERE {c} IS NULL").fetchone()[0]
            if csvnull != dbnull:
                print(f"WARNING {t}.{c}: {csvnull} empty in csv vs {dbnull} NULL in duckdb")
con.close()
print("done", DB)
