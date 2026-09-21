#!/usr/bin/env bash
# Re-run the entire 2026-09-12 Datenkrake audit from a clean checkout, in dependency
# order. This is the "one command" the audit's Done criteria refer to.
#
#   bash analysis/audit-2026-09-12/scripts/run_all.sh              # reuse the snapshot
#   bash analysis/audit-2026-09-12/scripts/run_all.sh --export     # pull a fresh one first
#
# Stage 0 (--export) is the only stage that touches production, and it is strictly
# read-only: a server-side COPY ... TO STDOUT streamed over SSH, with the session
# pinned default_transaction_read_only=on. Everything after stage 0 runs offline
# against data/csv-<date>/.
#
# A fresh export changes the snapshot date. Set SNAP_DATE and update SNAPSHOT_DATE in
# scripts/dk.py, or the scripts will keep reading the old snapshot.
#
# Families keep their scripts either in scripts/ (recon, A, B, C, channels) or in their
# own folder (D, E, F1, F2, G, groups). Both are called below; the layout is historical,
# not meaningful.
#
# Wall clock on the reference machine: ~35-50 min total. The heavy stages are C's
# changepoint pass (~280 s), F1's transcript cache + topic model, and F2's pairwise
# phash work.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
AUDIT="$(dirname "$HERE")"
REPO="$(cd "$AUDIT/../.." && pwd)"
PY="$REPO/.venv-analysis/Scripts/python.exe"
[ -x "$PY" ] || PY="$REPO/.venv-analysis/bin/python"      # POSIX venv layout
SNAP_DATE="${SNAP_DATE:-2026-09-12}"

[ -x "$PY" ] || { echo "missing venv; create it with:"; \
  echo "  py -3.11 -m venv .venv-analysis"; \
  echo "  .venv-analysis/Scripts/pip install -r $AUDIT/data-snapshot/requirements.txt"; \
  exit 1; }

cd "$REPO"
step(){ echo; echo "=== $* ==="; }
run(){ echo "--- $1"; "$PY" "$1"; }

if [ "${1:-}" = "--export" ]; then
  step "0. fresh read-only snapshot from PROD"
  bash "$HERE/export_snapshot.sh" "$SNAP_DATE"
fi

[ -d "$REPO/data/csv-$SNAP_DATE" ] || {
  echo "no snapshot at data/csv-$SNAP_DATE - run with --export"; exit 1; }

# ---------------------------------------------------------------------------
# 1. Recon. Everything downstream reads its outputs, so it runs alone and first.
#    It also builds the Parquet read-cache the rest of the audit shares.
# ---------------------------------------------------------------------------
step "1. recon: inventory, coverage/gaps, a-priori channel groups"
run "$HERE/00_recon.py"
run "$HERE/01_data_dictionary.py"

# ---------------------------------------------------------------------------
# 2. Corpus-wide structure, and the two collector defects the audit found.
# ---------------------------------------------------------------------------
step "2. global overview + the poll-stats zero-views defect"
run "$HERE/02_global_overview.py"
run "$HERE/03_zero_views_bug.py"
run "$HERE/04_composition_sunburst.py"
run "$HERE/05_delivery_shape.py"

# ---------------------------------------------------------------------------
# 3. Family G first among the families: it produces collector_gaps.csv and the
#    hourly gap mask that B, C, D and E all mask against.
# ---------------------------------------------------------------------------
step "3. family G - collector health, kiosk, cache-table staleness"
for s in 90_calendar_and_gaps 91_tier_cadence 92_channel_coverage \
         93_kiosk_and_orphans 94_kiosk_seen; do
  run "$AUDIT/global/G-collector/scripts/$s.py"
done

# ---------------------------------------------------------------------------
# 4. Forensics A and B.
# ---------------------------------------------------------------------------
step "4. family A - Benford, digit and round-number tests"
run "$HERE/10_digits.py"

step "5. family B - decrements, rewritten history, retro-edits"
for s in 20_decrements 20_jumps 20_subscribers 20_retroedits 20_editvelocity \
         20_zero_sentinel 20_purged_provenance; do
  run "$HERE/$s.py"
done

# ---------------------------------------------------------------------------
# 6. Family C. 30_common.py is a library; 30_pipeline.py is the heavy pass and
#    writes the cache the other three read.
# ---------------------------------------------------------------------------
step "6. family C - dynamics, changepoints, survival  (heaviest stage, ~280 s)"
for s in 30_pipeline 30_periodicity 30_survival 30_control_charts; do
  run "$HERE/$s.py"
done

# ---------------------------------------------------------------------------
# 7. Groups. Must precede any family that facets by grp_cluster / grp_topic.
# ---------------------------------------------------------------------------
step "7. groups - a-priori, topic, clustering, shared-audience network"
for s in 40_topic_groups 41_network 42_cluster 43_agreement 44_group_reports; do
  run "$AUDIT/groups/scripts/$s.py"
done

# ---------------------------------------------------------------------------
# 8. Family D. 50_features.py builds video_features.parquet that the rest read.
# ---------------------------------------------------------------------------
step "8. family D - correlation vs causation, A/B uplift, ITS/DiD, Granger"
for s in 50_features 50_correlation 50_variants 50_its_did 50_granger; do
  run "$AUDIT/global/D-causal/scripts/$s.py"
done

# ---------------------------------------------------------------------------
# 9. Family E.
# ---------------------------------------------------------------------------
step "9. family E - engagement outliers, comment forensics, bought-view screen"
for s in 60_engagement_outliers 60_comment_profile 60_comment_duplicates \
         60_comment_network 60_bought_view_signature 60_retention_shapes \
         60_sponsor_disclosure; do
  run "$AUDIT/forensics/E-anomaly/scripts/$s.py"
done

# ---------------------------------------------------------------------------
# 10. Family F. 70_00_cache.py parses the 144 MB transcript jsonb once;
#     80_01_unpack_features.py flattens thumbnail_features.data once.
# ---------------------------------------------------------------------------
step "10. family F1 - titles and transcripts"
for s in 70_00_cache 70_10_titles_zipf_heaps 70_20_titles_templates \
         70_30_titles_clickbait 70_40_titles_churn 70_50_vocab_drift \
         70_60_transcript_topics 70_70_speaking_rate 70_80_self_repetition \
         70_90_sponsor_placement 70_99_family_bhfdr; do
  run "$AUDIT/global/F1-text/scripts/$s.py"
done

step "11. family F2 - thumbnails, music, storyboards, retention shapes"
for s in 80_01_unpack_features 80_02_drift 80_03_phash_dedup \
         80_03b_phash_chaining_check 80_04_music 80_05_storyboard 80_06_heatmap \
         80_07_thumb_map 80_08_views 80_09_bh_summary; do
  run "$AUDIT/global/F2-media/scripts/$s.py"
done

# ---------------------------------------------------------------------------
# 12. Per-channel reports. Run sequentially: the Parquet cache build is atomic
#     but there is no point paying for four processes to contend for it.
# ---------------------------------------------------------------------------
step "12. per-channel reports (47 channels, 4 batches)"
for b in 1 2 3 4; do run "$HERE/ch_batch$b.py"; done

# ---------------------------------------------------------------------------
# 13. Adversarial cross-check: re-derives the top findings from the raw snapshot
#     with deliberately different methods and tries to break them. Must run after
#     every family, since it attacks their output.
# ---------------------------------------------------------------------------
step "13. adversarial cross-check of the top findings"
run "$AUDIT/forensics/crosscheck/scripts/98_crosscheck.py"

# ---------------------------------------------------------------------------
# 14. The phone-legible re-rendering of the figure set, into figures/simple/.
#     Presentation only -- it re-draws figures the families already produced,
#     from their own saved tables, and writes its own manifest. Must run after
#     every family, since it reads what they wrote.
# ---------------------------------------------------------------------------
step "14. simplified figure set (German, phone-legible)"
run "$HERE/90_simple_channels.py"
run "$HERE/91_simple_headline.py"

# ---------------------------------------------------------------------------
# 14b. Coverage set: a chart for every statistic in the snapshot, at three
#      levels. Strictly ordered -- the census decides what exists, the corpus
#      level writes the reference every channel chart compares itself against,
#      and the video level is the most expensive and least reusable, so it is
#      last. cx_reset first, so a metric that stopped being charted does not
#      leave an orphan PNG inflating the coverage percentage.
# ---------------------------------------------------------------------------
step "14b. metric census and the coverage figure set"
run "$HERE/cx_reset.py"
run "$HERE/92_metric_census.py"
run "$HERE/94_corpus_charts.py"
run "$HERE/95_channel_charts.py"
run "$HERE/98_video_charts.py"

step "14c. acceptance check over figures/simple/ (geometry + coverage)"
run "$HERE/96_check_simple.py"

# ---------------------------------------------------------------------------
# 15. Galleries, then verification. 97 must precede 99: it dedupes the manifest
#     and normalises the level labels that 99 checks.
# ---------------------------------------------------------------------------
step "15. contact-sheet galleries and the figure index"
run "$HERE/97_gallery.py"

step "16. verify"
run "$HERE/99_verify.py"

echo
echo "audit rebuilt: $AUDIT"
