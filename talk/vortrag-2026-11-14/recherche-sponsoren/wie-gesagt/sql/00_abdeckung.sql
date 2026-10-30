-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/00_abdeckung.sql
-- Coverage: transcripts of the 39 channels (generated vs. manual, language), segments and words.
SELECT t.lang, t.is_generated, t.is_translated, t.no_transcript, count(*) AS videos,
       count(*) FILTER (WHERE v.short) AS shorts
FROM transcripts t JOIN v ON v.id = t.video_id GROUP BY ALL ORDER BY videos DESC;
SELECT count(DISTINCT s.video_id) AS videos_with_segments, count(*) AS segments,
       sum(s.duration_s) / 3600 AS hours_segment_duration
FROM transcript_segments s JOIN v ON v.id = s.video_id;
SELECT count(*) AS videos, count(*) FILTER (WHERE short) AS shorts, min(pub_local), max(pub_local) FROM v;
