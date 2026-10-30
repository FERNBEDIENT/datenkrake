-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/werbung-im-video/sql/00_coverage.sql --limit 60
-- Coverage of ad segments, heatmaps and LLM adSegments on the 39 kiosk channels.
DESCRIBE ad_segments;
DESCRIBE video_ad_segments;
DESCRIBE heatmap_markers;
DESCRIBE video_heatmap;
DESCRIBE analysis_llm_video;
-- ad_segments per source and category on the 39
SELECT a.source, a.category, count(*) AS segs, count(DISTINCT a.video_id) AS videos, count(DISTINCT v.key) AS channels
FROM ad_segments a JOIN v ON v.id = a.video_id GROUP BY ALL ORDER BY 1, 2;
-- checked videos (video_ad_segments rows) on the 39
SELECT count(*) AS checked, count(*) FILTER (WHERE json_array_length(s.segments) > 0) AS with_any
FROM video_ad_segments s JOIN v ON v.id = s.video_id;
-- per channel: sponsorblock sponsor segments and transcript markers
SELECT v.key, ch.title,
  count(*) FILTER (WHERE a.source = 'sponsorblock' AND a.category = 'sponsor') AS sb_sponsor,
  count(*) FILTER (WHERE a.source = 'sponsorblock' AND a.category <> 'sponsor') AS sb_other,
  count(*) FILTER (WHERE a.source = 'transcript') AS tr,
  count(DISTINCT a.video_id) AS videos
FROM ad_segments a JOIN v ON v.id = a.video_id JOIN ch ON ch.key = v.key
GROUP BY ALL ORDER BY videos DESC;
-- heatmap coverage on the 39
SELECT count(DISTINCT h.video_id) AS heatmap_videos, count(DISTINCT h.video_id) FILTER (WHERE v.short) AS shorts
FROM heatmap_markers h JOIN v ON v.id = h.video_id;
