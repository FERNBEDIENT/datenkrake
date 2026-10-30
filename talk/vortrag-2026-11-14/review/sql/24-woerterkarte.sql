-- 24 woerterkarte: who feeds the map and its vacuum-robot island (the map is the 12.09.2026 keyword graph over all 47 channels)
-- Videos whose title or transcript names the island's brands, split by visible (39) and hidden (8) channels.
WITH docs AS (
  SELECT v.id, k.visible, k.channel_id,
         lower(coalesce(v.title, '')) AS title
  FROM videos v JOIN k_ch k ON k.channel_id = v.channel_id
  WHERE v.published_at < TIMESTAMP '2026-09-12 12:00:00'
), tr AS (
  SELECT s.video_id, bool_or(regexp_matches(lower(s.text), 'roborock|dreame|ecovacs|saugroboter')) AS hit
  FROM transcript_segments s GROUP BY s.video_id
)
SELECT d.visible,
       count(*) AS videos,
       count(*) FILTER (WHERE regexp_matches(d.title, 'roborock|dreame|ecovacs|saugroboter')) AS title_hits,
       count(*) FILTER (WHERE tr.hit) AS transcript_hits,
       count(*) FILTER (WHERE regexp_matches(d.title, 'roborock|dreame|ecovacs|saugroboter') OR tr.hit) AS any_hit
FROM docs d LEFT JOIN tr ON tr.video_id = d.id
GROUP BY d.visible ORDER BY d.visible;

-- the same per hidden channel (which hidden channels carry the island)
WITH tr AS (
  SELECT s.video_id, bool_or(regexp_matches(lower(s.text), 'roborock|dreame|ecovacs|saugroboter')) AS hit
  FROM transcript_segments s GROUP BY s.video_id
)
SELECT c.title, count(*) FILTER (WHERE regexp_matches(lower(v.title), 'roborock|dreame|ecovacs|saugroboter') OR tr.hit) AS videos_on_island_topics
FROM videos v JOIN kiosk_channel_config c ON c.channel_id = v.channel_id
LEFT JOIN tr ON tr.video_id = v.id
WHERE v.published_at < TIMESTAMP '2026-09-12 12:00:00'
GROUP BY c.title ORDER BY 2 DESC LIMIT 12;

-- the keyword graph itself: the newest stored keyword map in this snapshot and its cohort count (47 = all channels)
SELECT scope, generated_at, json_array_length(data->'cohorts') AS cohorts FROM analysis_network WHERE scope = 'keywords';
