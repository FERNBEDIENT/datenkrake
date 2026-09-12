-- The full read-only snapshot export. Driven by ../scripts/export_snapshot.sh, which
-- runs one COPY per table and streams it through SSH into data/csv-<date>/<table>.csv.gz.
--
-- Session guards are set via PGOPTIONS rather than SET statements, because a second
-- psql -c makes psql echo its "SET" command tag onto stdout, which corrupts the CSV
-- stream. That bug is why the first export of this audit had to be discarded and redone.
--
--   PGOPTIONS="-c default_transaction_read_only=on -c statement_timeout=900s \
--              -c idle_in_transaction_session_timeout=60s"

-- The export timestamp every report cites.
SELECT now() AS export_ts;

COPY channels                      TO STDOUT WITH (FORMAT csv, HEADER true);
COPY videos                        TO STDOUT WITH (FORMAT csv, HEADER true);
COPY video_stats                   TO STDOUT WITH (FORMAT csv, HEADER true);
COPY channel_stats                 TO STDOUT WITH (FORMAT csv, HEADER true);
COPY video_titles                  TO STDOUT WITH (FORMAT csv, HEADER true);
COPY video_descriptions            TO STDOUT WITH (FORMAT csv, HEADER true);
COPY thumbnails                    TO STDOUT WITH (FORMAT csv, HEADER true);
COPY video_variants                TO STDOUT WITH (FORMAT csv, HEADER true);
COPY transcripts                   TO STDOUT WITH (FORMAT csv, HEADER true);
COPY analysis_video                TO STDOUT WITH (FORMAT csv, HEADER true);
COPY video_heatmap                 TO STDOUT WITH (FORMAT csv, HEADER true);
COPY video_ad_segments             TO STDOUT WITH (FORMAT csv, HEADER true);
COPY video_storyboard              TO STDOUT WITH (FORMAT csv, HEADER true);
COPY video_music                   TO STDOUT WITH (FORMAT csv, HEADER true);
COPY channel_posts                 TO STDOUT WITH (FORMAT csv, HEADER true);
COPY analysis_channel              TO STDOUT WITH (FORMAT csv, HEADER true);
COPY comments                      TO STDOUT WITH (FORMAT csv, HEADER true);
COPY analysis_llm_video            TO STDOUT WITH (FORMAT csv, HEADER true);
COPY analysis_llm_sponsor          TO STDOUT WITH (FORMAT csv, HEADER true);
COPY analysis_comments_video       TO STDOUT WITH (FORMAT csv, HEADER true);
COPY analysis_comments_channel     TO STDOUT WITH (FORMAT csv, HEADER true);
COPY analysis_network              TO STDOUT WITH (FORMAT csv, HEADER true);
COPY thumbnail_features            TO STDOUT WITH (FORMAT csv, HEADER true);
COPY comments_meta                 TO STDOUT WITH (FORMAT csv, HEADER true);
COPY sponsor_quiz_config           TO STDOUT WITH (FORMAT csv, HEADER true);
COPY api_calls                     TO STDOUT WITH (FORMAT csv, HEADER true);
COPY kiosk_players                 TO STDOUT WITH (FORMAT csv, HEADER true);
COPY kiosk_scores                  TO STDOUT WITH (FORMAT csv, HEADER true);
COPY kiosk_seen                    TO STDOUT WITH (FORMAT csv, HEADER true);
COPY kiosk_balances                TO STDOUT WITH (FORMAT csv, HEADER true);
-- Not in schema.ts; an undocumented artefact investigated in forensics/B-monotonicity/.
COPY channel_stats_purged_20260619 TO STDOUT WITH (FORMAT csv, HEADER true);
