-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/92_sponsorblock_anfang.sql --limit 200
-- Exploration: transcript text in the ten seconds around the start of every SponsorBlock sponsor segment on the 39 channels (161 segments, 135 of them Spiel und Zeug). Used to read how ad reads open.
CREATE TEMP TABLE _a AS SELECT a.video_id, v.key, a.start_ms, a.end_ms FROM ad_segments a JOIN v ON v.id = a.video_id WHERE a.source='sponsorblock' AND a.category='sponsor';
SELECT a.key, a.video_id, round(a.start_ms/1000) AS st, string_agg(s.text, ' ' ORDER BY s.idx) AS txt
FROM _a a JOIN transcript_segments s ON s.video_id = a.video_id AND s.start_s + s.duration_s >= a.start_ms/1000.0 - 1 AND s.start_s <= a.start_ms/1000.0 + 9
GROUP BY ALL ORDER BY a.key, a.video_id, st;
