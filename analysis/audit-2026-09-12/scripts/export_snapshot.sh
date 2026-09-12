#!/usr/bin/env bash
# Read-only full export of the PROD datenkrake Postgres into data/csv-<DATE>/*.csv.gz
#
# Every table is streamed server-side (COPY ... TO STDOUT) through SSH and gzipped
# locally, so nothing is written on the prod VM and no disk is consumed there.
# The session is pinned read-only; a stray write would error rather than land.
#
#   usage: export_snapshot.sh [YYYY-MM-DD]     (default: today)
set -euo pipefail
DATE="${1:-$(date +%F)}"
HOST="${DK_HOST:-ubuntu@62.176.249.205}"
CTR="${DK_CTR:-datenkrake-postgres-1}"
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
OUT="$ROOT/data/csv-$DATE"
mkdir -p "$OUT"

TABLES="channels videos video_stats channel_stats video_titles video_descriptions
thumbnails video_variants transcripts analysis_video video_heatmap video_ad_segments
video_storyboard video_music channel_posts analysis_channel comments analysis_llm_video
analysis_llm_sponsor analysis_comments_video analysis_comments_channel analysis_network
thumbnail_features comments_meta sponsor_quiz_config api_calls kiosk_players kiosk_scores
kiosk_seen kiosk_balances channel_stats_purged_20260619"

# Session guards travel via PGOPTIONS rather than extra -c statements: a second -c
# makes psql print its "SET" command tag to stdout, which corrupts the CSV stream.
PGOPT="-c default_transaction_read_only=on -c statement_timeout=900s -c idle_in_transaction_session_timeout=60s"

# The export timestamp every report must cite: the DB clock at the moment we start.
ssh -o BatchMode=yes "$HOST" \
  "sudo -n docker exec -i -e PGOPTIONS=\"$PGOPT\" $CTR psql -qtAX -U datenkrake -d datenkrake \
   -c \"select now()\"" | tr -d '\r' > "$OUT/EXPORT_TS.txt"
echo "export_ts (db clock): $(cat "$OUT/EXPORT_TS.txt")"

for t in $TABLES; do
  printf '  %-32s' "$t"
  ssh -o BatchMode=yes "$HOST" \
    "sudo -n docker exec -i -e PGOPTIONS=\"$PGOPT\" $CTR psql -v ON_ERROR_STOP=1 -qX \
     -U datenkrake -d datenkrake \
     -c \"COPY $t TO STDOUT WITH (FORMAT csv, HEADER true)\"" \
    | gzip -6 > "$OUT/$t.csv.gz"
  echo "$(du -h "$OUT/$t.csv.gz" | cut -f1)"
done

( cd "$OUT" && sha256sum *.csv.gz EXPORT_TS.txt > SHA256SUMS.txt )
echo "done -> $OUT"
