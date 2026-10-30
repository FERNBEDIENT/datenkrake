-- Most likes on the first day (24 h after published_at) since likes are recorded (June 2026).
-- 39 kiosk channels. Two ways: max(likes) up to 24 h, and the last poll before 24 h
-- (arg_max). Only videos with a poll between 22 and 24 h count, so a polling gap does not
-- hide or shorten a first day.
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

WITH f AS (
  SELECT v.id, vis.title AS channel, v.published_at, v.is_short,
         max(s.likes) AS likes_max24,
         arg_max(s.likes, s.observed_at) AS likes_last24,
         arg_max(s.views, s.observed_at) AS views_last24,
         max(s.observed_at) AS last_poll
  FROM videos v JOIN vis ON vis.id = v.channel_id
  JOIN video_stats s ON s.video_id = v.id
   AND s.observed_at >= v.published_at AND s.observed_at <= v.published_at + INTERVAL 24 HOUR
  WHERE v.published_at >= '2026-06-01' AND v.published_at < '2026-10-29'
  GROUP BY 1, 2, 3, 4)
SELECT channel, id, published_at::date AS pub, is_short, likes_max24, likes_last24, views_last24,
       round(100.0 * likes_last24 / views_last24, 1) AS like_pct, last_poll
FROM f WHERE last_poll >= published_at + INTERVAL 22 HOUR
ORDER BY likes_last24 DESC LIMIT 8;

-- the video now (latest poll in the snapshot)
SELECT video_id, max(observed_at) AS at_, arg_max(views, observed_at) AS views, arg_max(likes, observed_at) AS likes
FROM video_stats WHERE video_id = 'k3-Z5H6bGXw' GROUP BY 1;
