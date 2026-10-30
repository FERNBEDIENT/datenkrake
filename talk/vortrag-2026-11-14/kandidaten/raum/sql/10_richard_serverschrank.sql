-- R10 Richard Polzer: one video about his server rack, 100 new subscribers in eleven days.
-- Below 1 000 subscribers YouTube shows the exact count, so these steps are real people.

-- 1) subscribers, daily maximum, at fixed days
WITH d AS (SELECT observed_at::date AS dd, max(subscribers) AS s FROM channel_stats
           WHERE channel_id = 'UCQFKC_zmRnhR3DcGL4JtWuQ' GROUP BY 1)
SELECT dd, s FROM d
WHERE dd IN (DATE '2026-06-04', '2026-06-20', '2026-07-20', '2026-08-20', '2026-09-20', '2026-10-17', '2026-10-18',
             '2026-10-19', '2026-10-20', '2026-10-22', '2026-10-25', '2026-10-29')
ORDER BY dd;

-- 2) gain before and after the upload on 2026-10-18
WITH d AS (SELECT observed_at::date AS dd, max(subscribers) AS s FROM channel_stats
           WHERE channel_id = 'UCQFKC_zmRnhR3DcGL4JtWuQ' GROUP BY 1)
SELECT (SELECT s FROM d WHERE dd = DATE '2026-10-17') - (SELECT s FROM d WHERE dd = (SELECT min(dd) FROM d)) AS gain_first_poll_to_1017,
       (SELECT min(dd) FROM d) AS first_poll_day,
       (SELECT s FROM d WHERE dd = DATE '2026-10-29') - (SELECT s FROM d WHERE dd = DATE '2026-10-17') AS gain_1017_to_1029;

-- 3) the video: views per day since upload (published after the 24 August counting change)
SELECT v.title, timezone('Europe/Berlin', v.published_at::timestamptz) AS published_berlin FROM videos v WHERE v.id = 'asYtYGBOYxQ';
SELECT observed_at::date AS d, max(views) AS views, max(likes) AS likes
FROM video_stats WHERE video_id = 'asYtYGBOYxQ' GROUP BY 1 ORDER BY 1;

-- 4) Richard's other long videos (cold tier, last polled in June, counted before 24 August)
SELECT v.title, v.published_at::date AS published, l.views, l.observed_at::date AS last_polled
FROM videos v JOIN video_stats_latest l ON l.video_id = v.id
WHERE v.channel_id = 'UCQFKC_zmRnhR3DcGL4JtWuQ' ORDER BY l.views DESC LIMIT 4;
