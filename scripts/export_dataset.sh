#!/usr/bin/env bash
# Export the published dataset: every data table as <table>.csv.gz, the thumbnail
# images as one tar, plus EXPORT_TS.txt and SHA256SUMS.txt. Read-only: tables are
# streamed with COPY ... TO STDOUT, nothing is written on the database host.
#
#   DK_HOST=user@host bash scripts/export_dataset.sh [out-dir]   # over SSH
#   DK_HOST=local     bash scripts/export_dataset.sh [out-dir]   # docker on this machine
#
# Env:
#   DK_HOST      ssh target of the docker host, or "local"            (required)
#   DK_CTR       postgres container            (default datenkrake-postgres-1)
#   DK_THUMBS    docker volume with the thumbnails (default datenkrake_thumbs,
#                empty = skip the images)
#   DK_SPLIT     split files larger than this, e.g. 1900M for GitHub releases
#                (default: no splitting)
#
# No usernames: comments come without author name and channel id, and @handles
# in their texts are masked. The sponsor and comment analyses and the networks come
# through the views of schema "open", which drop the quoted comments and mask
# handles (migrations 0024-0029).
#
# Not exported: kiosk_players, kiosk_scores, kiosk_seen, kiosk_balances (names and
# scores of people who played at the kiosk), kiosk_channel_config and
# sponsor_quiz_config (kiosk settings), api_calls (unused), analysis_llm_video (quotes
# comments word for word).
set -euo pipefail
# Git Bash would rewrite container paths such as /t into Windows paths.
export MSYS_NO_PATHCONV=1

: "${DK_HOST:?set DK_HOST to user@host or local}"
CTR="${DK_CTR:-datenkrake-postgres-1}"
THUMBS="${DK_THUMBS-datenkrake_thumbs}"
OUT="${1:-data/dataset-$(date +%F)}"
mkdir -p "$OUT"

TABLES="channels channel_stats channel_posts
videos video_stats video_titles video_descriptions video_variants
thumbnails thumbnail_features
transcripts video_heatmap video_ad_segments video_storyboard video_music
comments_meta comment_labels
analysis_video analysis_channel analysis_comment_signals"
# Same rows as on the open endpoint.
OPEN_VIEWS="analysis_llm_sponsor analysis_comments_video
analysis_comments_channel analysis_network"
# The handle pattern of migration 0029: "@" plus a name with at least one letter.
HANDLE_RE='(^|[^A-Za-z0-9_.@-])@(?=[0-9_.-]*[^0-9_.\-[:space:],;:!?()\[\]{}"'"''"'„“”»«‹›/\\<>*|…+=&#%~^`$])[^[:space:],;:!?()\[\]{}"'"''"'„“”»«‹›/\\<>*|…+=&#%~^`$]*[^[:space:],;:!?()\[\]{}"'"''"'„“”»«‹›/\\<>*|…+=&#%~^`$.-]'
COMMENTS_SQL="SELECT id, video_id, parent_id, reply_level, author_is_creator, author_is_verified,
  regexp_replace(text, '$HANDLE_RE', '\1@…', 'g') AS text, like_count, reply_count, is_hearted,
  published_time_text, rank_snapshot, first_seen_at, last_seen_at, observation_n
FROM comments"

# Runs a command on the docker host. Over SSH the arguments are re-quoted so they
# survive the remote shell.
on_host() {
  if [ "$DK_HOST" = local ]; then
    "$@"
  else
    ssh -o BatchMode=yes "$DK_HOST" "sudo -n $(printf '%q ' "$@")"
  fi
}

# Session guards go through PGOPTIONS: a second -c would make psql print "SET"
# into the CSV stream.
PGOPT="-c default_transaction_read_only=on -c statement_timeout=3600s"
psql_host() {
  on_host docker exec -i -e "PGOPTIONS=$PGOPT" "$CTR" \
    psql -v ON_ERROR_STOP=1 -qtAX -U datenkrake -d datenkrake "$@"
}

psql_host -c "select now()" | tr -d '\r' > "$OUT/EXPORT_TS.txt"
echo "export timestamp (db clock): $(cat "$OUT/EXPORT_TS.txt")"

copy_out() { # name, query
  printf '  %-28s' "$1"
  psql_host -c "COPY ($2) TO STDOUT WITH (FORMAT csv, HEADER true)" | gzip -6 > "$OUT/$1.csv.gz"
  du -h "$OUT/$1.csv.gz" | cut -f1
}
for t in $TABLES; do copy_out "$t" "SELECT * FROM public.$t"; done
for t in $OPEN_VIEWS; do copy_out "$t" "SELECT * FROM open.$t"; done
copy_out comments "$COMMENTS_SQL"

if [ -n "$THUMBS" ]; then
  printf '  %-28s' "thumbs.tar"
  # The images are JPEG/WebP already, so the tar is not compressed.
  on_host docker run --rm -v "$THUMBS:/t:ro" alpine tar -C /t -cf - . > "$OUT/thumbs.tar"
  du -h "$OUT/thumbs.tar" | cut -f1
fi

if [ -n "${DK_SPLIT:-}" ]; then
  for f in "$OUT"/*.csv.gz "$OUT"/thumbs.tar; do
    [ -f "$f" ] || continue
    if [ "$(stat -c %s "$f")" -gt "$(numfmt --from=iec "$DK_SPLIT")" ]; then
      split -b "$DK_SPLIT" -d -a 2 "$f" "$f.part" && rm "$f"
      echo "  split $(basename "$f") (join with: cat $(basename "$f").part* > $(basename "$f"))"
    fi
  done
fi

( cd "$OUT" && rm -f SHA256SUMS.txt && files=(*) && sha256sum -- "${files[@]}" > SHA256SUMS.txt )
echo "done -> $OUT"
