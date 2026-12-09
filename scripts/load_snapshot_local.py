"""Load an open-data snapshot (data/csv-YYYY-MM-DD) into the local dev Postgres, so the kiosk
can run on real numbers without touching prod.

    docker compose -f infra/compose.dev.yml up -d          # Postgres :5433, Redis :6380
    DATABASE_URL=postgres://datenkrake:datenkrake@127.0.0.1:5433/datenkrake npx tsx packages/db/src/migrate.ts
    python scripts/load_snapshot_local.py data/csv-2026-10-30
    # another container: DK_DEV_CTR=<name> python scripts/load_snapshot_local.py ...
    # API:  DATABASE_URL=... REDIS_URL=redis://127.0.0.1:6380 API_PORT=3011 npx tsx apps/api/src/main.ts
    # web:  npx next dev -p 3010   (in apps/web)

If 5433/6380 are taken on this machine (a native Postgres), move the ports with a compose
override file; Node's postgres client does not accept an IPv6 host in brackets.

What the snapshot lacks, and what that means locally:
- comments, commenters and kiosk players are private: comment panels show 0 or stay empty,
  and the per-person lists in the comment analyses (superfans, top comments) are missing.
- thumbnails.storage_path and the storyboard file paths are not public: the loader makes the
  columns nullable and fills an empty path, so pages render without the stored images.
- channel_stats.total_views is empty in the export, so the view-growth charts stay empty.
- kiosk_channel_config is filled from talk/vortrag-2026-11-14/scripts/kiosk_channel_config.csv,
  so the channels hidden on prod stay hidden locally.

Only for this throwaway dev database: it truncates every table it loads.
"""
import csv
import gzip
import io
import os
import pathlib
import subprocess
import sys
import time

csv.field_size_limit(10**9)
ROOT = pathlib.Path(__file__).resolve().parents[1]
CONTAINER = os.environ.get("DK_DEV_CTR", "datenkrake-dev-postgres-1")
PSQL = ["docker", "exec", "-i", CONTAINER, "psql", "-U", "datenkrake", "-v", "ON_ERROR_STOP=1", "-q"]
CONFIG = ROOT / "talk/vortrag-2026-11-14/scripts/kiosk_channel_config.csv"


def q(sql):
    r = subprocess.run(PSQL + ["-At", "-c", sql], capture_output=True, text=True, encoding="utf-8")
    if r.returncode:
        sys.exit(r.stderr)
    return r.stdout


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    snap = pathlib.Path(sys.argv[1])
    q("ALTER TABLE thumbnails ALTER storage_path DROP NOT NULL;"
      "ALTER TABLE video_storyboard ALTER rel_dir DROP NOT NULL;"
      "ALTER TABLE video_storyboard ALTER ext DROP NOT NULL")
    cols = {}
    for line in q("SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public'").splitlines():
        t, c = line.split("|")
        cols.setdefault(t, set()).add(c)
    # plain .csv or the .csv.gz files that scripts/export_dataset.sh writes
    files = {f.name.split(".")[0]: f for f in sorted(snap.glob("*.csv*")) if f.name.split(".")[0] in cols}
    for t in ["channels", "videos"] + sorted(set(files) - {"channels", "videos"}):
        t0 = time.time()
        opener = gzip.open if files[t].suffix == ".gz" else open
        with opener(files[t], "rt", encoding="utf-8", newline="") as fh:
            rd = csv.reader(fh)
            hdr = next(rd)
            # the open views add a few convenience columns the tables do not have
            keep = [i for i, h in enumerate(hdr) if h in cols[t]]
            names = ",".join(f'"{hdr[i]}"' for i in keep)
            p = subprocess.Popen(PSQL + ["-c", "SET session_replication_role = replica", "-c", f"TRUNCATE {t} CASCADE",
                                         "-c", f"COPY {t}({names}) FROM STDIN WITH (FORMAT csv)"],
                                 stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            w = io.TextIOWrapper(p.stdin, encoding="utf-8", newline="")
            cw = csv.writer(w)
            n = 0
            for row in rd:
                cw.writerow([row[i] for i in keep])
                n += 1
            w.close()
            _, err = p.communicate()
            if p.returncode:
                sys.exit(f"{t}: {err.decode('utf-8', 'replace')[:500]}")
        print(f"{t}: {n} rows, {time.time() - t0:.0f} s", flush=True)
    q("UPDATE thumbnails SET storage_path = '' WHERE storage_path IS NULL")
    rows = list(csv.DictReader(open(CONFIG, encoding="utf-8")))
    vals = ",".join(f"('{r['channel_id']}', {'true' if r['visible'] == 't' else 'false'})" for r in rows)
    q(f"INSERT INTO kiosk_channel_config (channel_id, visible) VALUES {vals} "
      "ON CONFLICT (channel_id) DO UPDATE SET visible = excluded.visible")
    print("kiosk_channel_config:", q("SELECT visible, count(*) FROM kiosk_channel_config GROUP BY 1").strip().replace("\n", "; "))
    q("ANALYZE")


if __name__ == "__main__":
    main()
