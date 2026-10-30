-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/00_schema.sql --limit 200
SELECT table_name, string_agg(column_name || ':' || data_type, ', ' ORDER BY ordinal_position) cols
FROM information_schema.columns WHERE table_schema='main' AND table_name IN
 ('video_descriptions','transcript_segments','transcripts','video_titles','videos','analysis_llm_video','ad_segments','kiosk_channel_config','analysis_comments_video')
GROUP BY 1;
SELECT count(*) n_videos, sum(short::int) shorts FROM v;
SELECT model, count(*), sum(v.short::int) FROM analysis_llm_video a JOIN v ON v.id=a.video_id GROUP BY 1 ORDER BY 2 DESC;
