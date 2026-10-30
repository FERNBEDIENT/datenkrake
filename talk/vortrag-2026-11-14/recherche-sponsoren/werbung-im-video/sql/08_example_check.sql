-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/werbung-im-video/sql/08_example_check.sql --limit 40
-- Spot check for candidate 2: three Spiel und Zeug videos with a SponsorBlock sponsor range.
-- Shows the range, the most replayed marker, and the transcript lines at the start and end of the range.
CREATE TEMP TABLE ex AS
SELECT a.video_id, a.start_ms / 1000.0 AS s0, a.end_ms / 1000.0 AS s1, v.title
FROM ad_segments a JOIN v ON v.id = a.video_id
WHERE a.source = 'sponsorblock' AND a.category = 'sponsor' AND v.key = 'spiel_und_zeug'
  AND a.video_id IN (SELECT video_id FROM heatmap_markers)
ORDER BY hash(a.video_id) LIMIT 3;
SELECT ex.video_id, strip_accents(ex.title) AS title, round(s0) AS s0, round(s1) AS s1,
  (SELECT round(arg_max(start_ms, score) / 1000.0) FROM heatmap_markers h WHERE h.video_id = ex.video_id AND h.idx >= 2) AS peak_s,
  (SELECT round(max(marker_duration_ms) / 1000.0, 1) FROM heatmap_markers h WHERE h.video_id = ex.video_id) AS marker_s
FROM ex;
SELECT ex.video_id, round(t.start_s) AS s, strip_accents(t.text) AS text
FROM ex JOIN transcript_segments t ON t.video_id = ex.video_id
WHERE t.start_s BETWEEN s0 - 4 AND s0 + 6 OR t.start_s BETWEEN s1 - 6 AND s1 + 4 ORDER BY 1, 2;
