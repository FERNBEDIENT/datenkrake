-- Richard Polzer: the server-rack video of 18.10.2026 and the subscriber jump after it.
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

-- 1. displayed subscriber count per day (below 1 000 YouTube shows the exact number)
SELECT observed_at::date AS dy, min(subscribers) AS min_subs, max(subscribers) AS max_subs, count(*) AS polls
FROM channel_stats WHERE channel_id = 'UCQFKC_zmRnhR3DcGL4JtWuQ' AND observed_at >= '2026-09-01'
GROUP BY 1 ORDER BY 1;

-- 2. how long it stood still before: distinct values 01.09.-17.10.
SELECT count(DISTINCT subscribers) AS distinct_values, min(subscribers) AS lo, max(subscribers) AS hi
FROM channel_stats WHERE channel_id = 'UCQFKC_zmRnhR3DcGL4JtWuQ'
  AND observed_at >= '2026-09-01' AND observed_at < '2026-10-18';

-- 3. the video: views and likes per day
SELECT observed_at::date AS dy, max(views) AS views, max(likes) AS likes, count(*) AS polls
FROM video_stats WHERE video_id = 'asYtYGBOYxQ' GROUP BY 1 ORDER BY 1;

-- 4. his other videos: highest view count we ever saw (cold tier stops in June: lower bounds)
SELECT v.id, v.published_at::date AS pub, v.poll_tier, max(s.views) AS max_views_seen, max(s.observed_at)::date AS last_seen, v.title
FROM videos v JOIN video_stats s ON s.video_id = v.id
WHERE v.channel_id = 'UCQFKC_zmRnhR3DcGL4JtWuQ'
GROUP BY ALL ORDER BY max_views_seen DESC LIMIT 4;

-- 5. second way: views per subscriber (subscribers on the day before upload) for every
--    video of the 39 kiosk channels published 16.10.-29.10.2026, latest poll
WITH subs AS (
  SELECT channel_id, arg_max(subscribers, observed_at) AS subs_before
  FROM channel_stats WHERE observed_at < '2026-10-16' GROUP BY 1),
latest AS (
  SELECT video_id, arg_max(views, observed_at) AS views, max(observed_at) AS at_
  FROM video_stats GROUP BY 1)
SELECT vis.title AS channel, v.id, v.published_at::date AS pub, v.is_short, l.views, s.subs_before,
       round(l.views / s.subs_before, 1) AS views_per_subscriber, left(v.title, 55) AS title
FROM videos v JOIN vis ON vis.id = v.channel_id JOIN latest l ON l.video_id = v.id
JOIN subs s ON s.channel_id = v.channel_id
WHERE v.published_at >= '2026-10-16' AND v.published_at < '2026-10-30'
ORDER BY views_per_subscriber DESC LIMIT 6;
