"""Take a snapshot of the open schema for the talk deck.

    .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/scripts/snapshot.py data/csv-2026-11-12
    .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/scripts/build_deck_data.py data/csv-2026-11-12

Steps, reusing the fun-facts scripts by path (analysis/funfacts-2026-10-18/scripts/):
1. export_csv.py: every table of schema `open` from the public read replica to CSV, with the
   DB clock in EXPORT.txt (about a minute);
2. columns.csv: table, column and type from information_schema.columns of schema `open`
   (load_duckdb.py needs it; the old scripts did not write it);
3. load_duckdb.py: datenkrake.duckdb with explicit timestamp parsing;
4. flatten_json.py: helper tables transcript_segments, heatmap_markers, ad_segments,
   music_tracks, video_stats_latest;
5. kiosk_channel_config and kiosk_hidden_channels from scripts/kiosk_channel_config.csv
   (a copy of production's kiosk_channel_config; the open schema does not have it). Re-read
   it from production before the final snapshot and replace the CSV.

Options: --skip-export rebuilds the DuckDB file from CSVs that are already there;
--force allows writing into a folder that already holds a DuckDB file;
--kiosk-config PATH uses another copy of kiosk_channel_config.
"""
import argparse, csv, datetime as dt, pathlib, subprocess, sys, time

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parents[2]
FUNFACTS = REPO / "analysis" / "funfacts-2026-10-18" / "scripts"
URL = "postgresql://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake"


def step(name, args):
    t0 = time.time()
    print(f"== {name}", flush=True)
    subprocess.run([sys.executable, "-I", *map(str, args)], check=True, cwd=REPO)
    print(f"   {time.time() - t0:.0f} s", flush=True)


def write_columns(out):
    import psycopg
    with psycopg.connect(URL, autocommit=True) as conn:
        rows = conn.execute(
            "select table_name, column_name, data_type from information_schema.columns "
            "where table_schema = 'open' order by table_name, ordinal_position").fetchall()
    with open(out / "columns.csv", "w", encoding="utf-8", newline="") as f:
        csv.writer(f).writerows(rows)
    print(f"== columns.csv: {len(rows)} columns in {len({r[0] for r in rows})} tables", flush=True)


def load_kiosk_config(out, path):
    import duckdb
    rows = list(csv.DictReader(open(path, encoding="utf-8")))
    read_at = max(r["read_at"] for r in rows)
    visible = sum(r["visible"] in ("t", "true", "True", "1") for r in rows)
    con = duckdb.connect(str(out / "datenkrake.duckdb"))
    con.execute("SET TimeZone='UTC'")
    con.execute("DROP TABLE IF EXISTS kiosk_channel_config")
    con.execute("DROP TABLE IF EXISTS kiosk_hidden_channels")
    con.execute(f"""CREATE TABLE kiosk_channel_config AS
        SELECT channel_id, title, visible::BOOLEAN AS visible, read_at::TIMESTAMPTZ AS read_at
        FROM read_csv('{pathlib.Path(path).as_posix()}', header=true, all_varchar=true)""")
    con.execute("""CREATE TABLE kiosk_hidden_channels AS
        SELECT channel_id, title FROM kiosk_channel_config WHERE NOT visible""")
    missing = con.execute("""SELECT count(*) FROM channels c
        WHERE c.id NOT IN (SELECT channel_id FROM kiosk_channel_config)""").fetchone()[0]
    con.execute("CHECKPOINT")
    con.close()
    print(f"== kiosk_channel_config: {len(rows)} channels, {visible} visible, read {read_at}", flush=True)
    if missing:
        print(f"   WARNING: {missing} channels of the snapshot are not in {path}; the kiosk treats them as visible,"
              " the deck ignores them until channel_keys.csv has a key for them", flush=True)
    age = dt.datetime.now(dt.timezone.utc) - dt.datetime.fromisoformat(read_at.replace("+00", "+00:00"))
    if age > dt.timedelta(days=3):
        print(f"   NOTE: the kiosk config copy is {age.days} days old; re-read it from production for the final snapshot", flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out", help="snapshot folder, e.g. data/csv-2026-11-12")
    ap.add_argument("--skip-export", action="store_true")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--kiosk-config", default=str(HERE / "kiosk_channel_config.csv"))
    a = ap.parse_args()
    out = (REPO / a.out).resolve() if not pathlib.Path(a.out).is_absolute() else pathlib.Path(a.out)
    if (out / "datenkrake.duckdb").exists() and not a.force:
        sys.exit(f"{out} already has a datenkrake.duckdb; use --force to rebuild it")
    out.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    if not a.skip_export:
        step("export_csv.py", [FUNFACTS / "export_csv.py", out])
        write_columns(out)
    elif not (out / "columns.csv").exists():
        write_columns(out)
    step("load_duckdb.py", [FUNFACTS / "load_duckdb.py", out])
    step("flatten_json.py", [FUNFACTS / "flatten_json.py", out])
    load_kiosk_config(out, a.kiosk_config)
    print(f"snapshot ready in {time.time() - t0:.0f} s: {out}")


if __name__ == "__main__":
    main()
