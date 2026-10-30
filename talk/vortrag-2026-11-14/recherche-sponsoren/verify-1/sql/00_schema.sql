-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/00_schema.sql --limit 200
-- Columns of the tables used by the verifications, and the base counts on the 39.
SELECT table_name, string_agg(column_name || ':' || data_type, ', ' ORDER BY ordinal_position) AS cols
FROM information_schema.columns
WHERE table_name IN ('transcript_segments','transcripts','video_descriptions','analysis_comments_video','video_ad_segments','ad_segments','kiosk_channel_config','videos')
GROUP BY 1 ORDER BY 1;
SELECT count(*) AS videos, sum(short::INT) AS shorts, count(DISTINCT key) AS channels FROM v;
SELECT (SELECT count(*) FROM kiosk_channel_config) AS cfg_rows, (SELECT count(*) FROM kiosk_channel_config WHERE visible) AS visible, (SELECT count(*) FROM ch) AS ch_rows;
