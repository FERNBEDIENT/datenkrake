-- Dead end: do Shorts with a music credit get more views than the same channel's Shorts without?
-- Covered subset, latest stats row, log views, channels with >= 3 of each side.
WITH mus AS (
  SELECT DISTINCT video_id FROM music_tracks
  WHERE coalesce(artist,'') <> '' AND NOT regexp_matches(artist, '^[0-9]{4}$')
), x AS (
  SELECT v.channel_id, v.is_short, v.id IN (SELECT video_id FROM mus) AS m, ln(1 + s.views) AS lv
  FROM videos v JOIN video_stats_latest s ON s.video_id = v.id
  WHERE v.last_polled_at >= TIMESTAMP '2026-06-25 21:04' AND s.views > 0
), g AS (
  SELECT channel_id, is_short, avg(lv) FILTER (WHERE m) AS a1, avg(lv) FILTER (WHERE NOT m) AS a0,
         count(*) FILTER (WHERE m) AS n1, count(*) FILTER (WHERE NOT m) AS n0
  FROM x GROUP BY ALL HAVING count(*) FILTER (WHERE m) >= 3 AND count(*) FILTER (WHERE NOT m) >= 3
)
SELECT is_short, count(*) AS channels, sum(n1) AS music_videos, round(exp(avg(a1 - a0)), 2) AS geo_ratio,
       count(*) FILTER (WHERE a1 > a0) AS channels_music_higher
FROM g GROUP BY 1;
