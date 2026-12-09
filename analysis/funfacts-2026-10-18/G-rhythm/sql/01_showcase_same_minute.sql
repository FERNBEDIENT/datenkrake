-- Most distinct channels publishing in the same clock minute (UTC minute == Berlin minute).
SET TimeZone = 'UTC';
WITH m AS (
  SELECT date_trunc('minute', published_at) AS minute_utc, count(DISTINCT channel_id) AS channels, count(*) AS videos
  FROM videos GROUP BY 1)
SELECT minute_utc, timezone('Europe/Berlin', minute_utc::TIMESTAMPTZ) AS minute_berlin, channels, videos
FROM m ORDER BY channels DESC LIMIT 5;
-- The videos in the top minute, and every "Community Showcase/Vorstellung" title
SELECT c.title AS channel, v.id, timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ) AS berlin, v.title
FROM videos v JOIN channels c ON c.id = v.channel_id
WHERE date_trunc('minute', v.published_at) = TIMESTAMP '2024-09-09 15:00:00'
   OR v.title ILIKE '%community showcase%' OR v.title ILIKE '%community vorstellung%' OR v.title ILIKE '%community stellt sich vor%'
ORDER BY v.published_at;
