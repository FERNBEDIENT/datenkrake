-- Longest gap between two consecutive uploads of one channel (the channel came back), and
-- the channels silent longest as of the export (2026-10-18 22:08 UTC).
WITH g AS (
  SELECT channel_id, id, title, published_at, lag(published_at) OVER (PARTITION BY channel_id ORDER BY published_at) AS prev_at,
         lag(id) OVER (PARTITION BY channel_id ORDER BY published_at) AS prev_id
  FROM videos)
SELECT c.title AS channel, g.prev_id, g.prev_at, g.id AS comeback_id, g.published_at AS comeback_at, g.title,
       date_diff('day', g.prev_at, g.published_at) AS gap_days
FROM g JOIN channels c ON c.id = g.channel_id WHERE prev_at IS NOT NULL ORDER BY gap_days DESC LIMIT 5;
SELECT c.title, v.channel_id, arg_max(v.id, published_at) AS last_id, max(published_at) AS last_upload,
       round(date_diff('hour', max(published_at), TIMESTAMP '2026-10-18 22:08:04') / 24.0, 1) AS silent_days
FROM videos v JOIN channels c ON c.id = v.channel_id GROUP BY 1, 2 ORDER BY silent_days DESC LIMIT 5;
