-- Which single video gains most on a Saturday evening, and how much it moves.
-- Window 19:00-20:00 UTC (= 20:00-21:00 Berlin on 14.11.2026, a "good" collector hour).
-- Gain = last poll in the window minus last poll before the window, scaled to 60 min
-- by the time between those two polls; only videos with a poll in the 30 min before the
-- window and at least 2 polls inside it count (so the number is not a catch-up jump).
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

CREATE OR REPLACE TEMP TABLE w AS
SELECT d AS sat, d + TIME '19:00:00' AS t0, d + TIME '20:00:00' AS t1
FROM (VALUES (DATE '2026-09-12'),(DATE '2026-09-19'),(DATE '2026-09-26'),(DATE '2026-10-03'),
             (DATE '2026-10-10'),(DATE '2026-10-17'),(DATE '2026-10-24')) s(d);

CREATE OR REPLACE TEMP TABLE g AS
SELECT w.sat, s.video_id,
       arg_max(s.views, s.observed_at) FILTER (WHERE s.observed_at <= w.t0) AS v0,
       max(s.observed_at) FILTER (WHERE s.observed_at <= w.t0) AS o0,
       arg_max(s.views, s.observed_at) FILTER (WHERE s.observed_at > w.t0) AS v1,
       max(s.observed_at) FILTER (WHERE s.observed_at > w.t0) AS o1,
       arg_max(s.likes, s.observed_at) FILTER (WHERE s.observed_at <= w.t0) AS l0,
       arg_max(s.likes, s.observed_at) FILTER (WHERE s.observed_at > w.t0) AS l1,
       count(*) FILTER (WHERE s.observed_at > w.t0) AS polls_in
FROM w JOIN video_stats s ON s.observed_at > w.t0 - INTERVAL 30 MINUTE AND s.observed_at <= w.t1
GROUP BY 1, 2;

CREATE OR REPLACE TEMP TABLE r AS
SELECT g.*, vis.title AS channel, v.title, v.published_at, v.is_short,
       round((v1 - v0) / (epoch(o1 - o0) / 3600.0)) AS views_per_hour,
       round((l1 - l0) / (epoch(o1 - o0) / 3600.0)) AS likes_per_hour,
       row_number() OVER (PARTITION BY g.sat ORDER BY (v1 - v0) / (epoch(o1 - o0) / 3600.0) DESC) AS rk
FROM g JOIN videos v ON v.id = g.video_id JOIN vis ON vis.id = v.channel_id
WHERE g.polls_in >= 2 AND g.o0 IS NOT NULL AND epoch(g.o1 - g.o0) >= 1200;

-- top 3 per Saturday
SELECT sat, rk, channel, video_id, published_at, is_short, polls_in, views_per_hour, likes_per_hour,
       round(views_per_hour / 60.0, 1) AS views_per_minute, left(title, 60) AS title
FROM r WHERE rk <= 3 ORDER BY sat, rk;

-- how many videos qualify per Saturday (= how many the API would show moving)
SELECT sat, count(*) AS moving_videos, sum(views_per_hour) AS sum_views_per_hour,
       median(views_per_hour) AS median_views_per_hour
FROM r GROUP BY 1 ORDER BY 1;

-- the newest Spiel und Zeug video on each Saturday evening (Andreas uploads Saturdays 09:00)
SELECT sat, video_id, published_at, polls_in, views_per_hour, likes_per_hour, left(title, 60) AS title
FROM r WHERE channel = 'Spiel und Zeug' AND published_at::date = sat ORDER BY sat;

-- fallback if Andreas uploads nothing on the day: his newest older long-form video
-- (2 to 8 days old) on the same Saturday evenings
SELECT sat, video_id, published_at, polls_in, views_per_hour, round(views_per_hour / 60.0, 1) AS views_per_minute,
       left(title, 60) AS title
FROM r WHERE channel = 'Spiel und Zeug' AND NOT is_short
  AND published_at::date < sat AND published_at >= sat - INTERVAL 8 DAY
ORDER BY sat, published_at DESC;
