-- serverschrank: Richard Polzer subscribers (daily max, Berlin days), gain before / after the Serverschrank video, its views
WITH d AS (
  SELECT (observed_at::timestamptz AT TIME ZONE 'Europe/Berlin')::date AS day, max(subscribers) AS subs, min(subscribers) AS subs_min, count(*) AS polls
  FROM channel_stats WHERE channel_id = 'UCQFKC_zmRnhR3DcGL4JtWuQ' GROUP BY 1)
SELECT min(day) AS first_day, max(day) AS last_day,
       arg_min(subs, day) AS subs_first, arg_max(subs, day) AS subs_last,
       max(subs) FILTER (WHERE day = DATE '2026-10-17') AS subs_day_before,
       max(subs) FILTER (WHERE day = DATE '2026-10-18') AS subs_upload_day,
       min(subs_min) FILTER (WHERE day < DATE '2026-10-18') AS min_before, max(subs) FILTER (WHERE day < DATE '2026-10-18') AS max_before
FROM d;
-- the video
SELECT id, title, published_at, pub_berlin, is_short, poll_tier, last_polled_at FROM vv WHERE key = 'richard_polzer' AND title ILIKE '%serverschrank%';
-- its views: max per Berlin day
SELECT (observed_at::timestamptz AT TIME ZONE 'Europe/Berlin')::date AS day, max(views) AS views_max_day, count(*) AS polls
FROM video_stats WHERE video_id IN (SELECT id FROM vv WHERE key = 'richard_polzer' AND title ILIKE '%serverschrank%')
GROUP BY 1 ORDER BY 1;
-- Richard Polzer uploads since May 2026
SELECT pub_berlin::date AS day, is_short, title FROM vv WHERE key = 'richard_polzer' AND pub_berlin >= '2026-05-01' ORDER BY pub_berlin;
