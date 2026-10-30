-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/werbung-im-video/sql/01_peak_at_ad_end_39.sql --limit 60
-- Redo of the old "most replayed moment = end of the ad" result on the 39 kiosk channels only.
-- Videos whose single most-replayed heatmap marker is the marker containing the end of a
-- SponsorBlock segment or one of its two neighbours. Only segments covering >= 2 full markers.
-- Chance: 3 of 100 markers = 3 %.
CREATE TEMP TABLE sp AS
SELECT a.video_id, a.idx AS sid, a.category, a.start_ms, a.end_ms::BIGINT AS end_ms, v.key
FROM ad_segments a JOIN v ON v.id = a.video_id
WHERE a.source = 'sponsorblock' AND NOT v.short;
CREATE TEMP TABLE hm AS
SELECT h.* FROM heatmap_markers h WHERE h.video_id IN (SELECT video_id FROM sp);
CREATE TEMP TABLE endmk AS
SELECT sp.video_id, sp.sid, sp.category, sp.key, h.idx AS eidx
FROM sp JOIN hm h ON h.video_id = sp.video_id AND sp.end_ms >= h.start_ms AND sp.end_ms < h.start_ms + h.marker_duration_ms;
CREATE TEMP TABLE nin AS
SELECT sp.video_id, sp.sid, count(*) AS n_in
FROM sp JOIN hm h ON h.video_id = sp.video_id AND h.start_ms >= sp.start_ms AND h.start_ms + h.marker_duration_ms <= sp.end_ms
GROUP BY ALL;
-- peak from marker 2 on (the first two markers are the video start and can be higher)
CREATE TEMP TABLE pk AS
SELECT video_id, arg_max(idx, score) AS pi, arg_max(idx, score) FILTER (WHERE idx >= 2) AS pi2 FROM hm GROUP BY 1;
CREATE TEMP TABLE x AS
SELECT e.*, (pk.pi BETWEEN e.eidx - 1 AND e.eidx + 1) AS peak_at_end, (pk.pi2 BETWEEN e.eidx - 1 AND e.eidx + 1) AS peak2_at_end,
       (pk.pi = e.eidx OR pk.pi = e.eidx + 1) AS peak_at_end_strict
FROM endmk e JOIN nin USING (video_id, sid) JOIN pk USING (video_id) WHERE n_in >= 2;
SELECT category, coalesce(key, 'alle 39') AS ch, count(DISTINCT video_id) AS n_videos,
  count(DISTINCT video_id) FILTER (WHERE peak_at_end) AS peak_at_end,
  round(100.0 * count(DISTINCT video_id) FILTER (WHERE peak_at_end) / count(DISTINCT video_id), 1) AS pct,
  count(DISTINCT video_id) FILTER (WHERE peak2_at_end) AS peak_from2_at_end,
  count(DISTINCT video_id) FILTER (WHERE peak_at_end_strict) AS strict
FROM x GROUP BY GROUPING SETS ((category), (category, key)) ORDER BY category, n_videos DESC;
