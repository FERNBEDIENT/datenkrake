-- Two checks behind the live-slide recommendation.
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

-- 1. video_stats rows per UTC hour of day, last 4 weeks (2026-10-02 .. 2026-10-29).
--    Hours starting at 0, 3, 6, ..., 21 UTC carry far fewer rows: the 3-hourly
--    network/map recompute (apps/worker/src/scheduler.ts, netBucket = 3 h) runs then.
SELECT hour(observed_at) AS hour_utc,
       count(*) AS rows_,
       round(count(*) / avg(count(*)) OVER (), 2) AS vs_mean,
       (hour(observed_at) % 3 = 0) AS three_hour_mark
FROM video_stats
WHERE observed_at >= '2026-10-02' AND observed_at < '2026-10-30'
GROUP BY 1 ORDER BY 1;

SELECT (hour(observed_at) % 3 = 0) AS three_hour_mark,
       round(avg(n), 0) AS avg_rows_per_hour
FROM (SELECT date_trunc('hour', observed_at) h, any_value(observed_at) observed_at, count(*) n
      FROM video_stats WHERE observed_at >= '2026-10-02' AND observed_at < '2026-10-30' GROUP BY 1)
GROUP BY 1;

-- 2. Subscriber counts during a 40-minute window on Saturday evenings (19:00-19:40 UTC,
--    = 20:00-20:40 Berlin on 14.11.): rows per channel and how many channels showed a
--    different subscriber number at the end than at the start.
WITH w AS (
  SELECT d AS sat, d + TIME '19:00:00' AS t0
  FROM (VALUES (DATE '2026-09-12'),(DATE '2026-09-19'),(DATE '2026-09-26'),(DATE '2026-10-03'),
               (DATE '2026-10-10'),(DATE '2026-10-17'),(DATE '2026-10-24')) s(d)),
c AS (
  SELECT w.sat, cs.channel_id,
         count(*) FILTER (WHERE cs.observed_at > w.t0 AND cs.observed_at <= w.t0 + INTERVAL 40 MINUTE) AS rows_in_window,
         arg_max(cs.subscribers, cs.observed_at) FILTER (WHERE cs.observed_at <= w.t0) AS subs_start,
         arg_max(cs.subscribers, cs.observed_at) FILTER (WHERE cs.observed_at <= w.t0 + INTERVAL 40 MINUTE) AS subs_end
  FROM w JOIN channel_stats cs ON cs.observed_at > w.t0 - INTERVAL 6 HOUR AND cs.observed_at <= w.t0 + INTERVAL 40 MINUTE
  JOIN vis ON vis.id = cs.channel_id
  GROUP BY 1, 2)
SELECT sat, count(*) AS channels, round(avg(rows_in_window), 1) AS avg_rows_per_channel,
       count(*) FILTER (WHERE subs_end <> subs_start) AS channels_with_changed_subs,
       string_agg(CASE WHEN subs_end <> subs_start THEN channel_id || ' ' || subs_start || '->' || subs_end END, '; ') AS changes
FROM c GROUP BY 1 ORDER BY 1;

-- 3. Typical subscriber change per day in the last 12 days, and how long one visible step
--    takes (YouTube shows 3 significant digits: step 1 below 1 000, 10 below 10 000,
--    100 below 100 000, 1 000 above).
WITH d AS (SELECT channel_id, observed_at::date AS dy, max(subscribers) AS subs
           FROM channel_stats GROUP BY 1, 2),
g AS (SELECT vis.title, a.subs AS s1018, b.subs AS s1029, (b.subs - a.subs) / 11.0 AS per_day,
             CASE WHEN b.subs < 1000 THEN 1 WHEN b.subs < 10000 THEN 10 WHEN b.subs < 100000 THEN 100 ELSE 1000 END AS step
      FROM vis JOIN d a ON a.channel_id = vis.id AND a.dy = '2026-10-18'
               JOIN d b ON b.channel_id = vis.id AND b.dy = '2026-10-29')
SELECT title, s1018, s1029, round(per_day, 1) AS per_day, step,
       CASE WHEN per_day > 0 THEN round(step / per_day * 24, 1) END AS hours_per_visible_step
FROM g ORDER BY hours_per_visible_step NULLS LAST;

-- 4. since when: ratio of rows in the 3-hour-mark hours to the other hours, per week
SELECT date_trunc('week', observed_at)::date AS week,
       round(avg(n) FILTER (WHERE hour(h) % 3 = 0) / avg(n) FILTER (WHERE hour(h) % 3 <> 0), 2) AS mark_vs_other
FROM (SELECT date_trunc('hour', observed_at) AS h, any_value(observed_at) AS observed_at, count(*) AS n
      FROM video_stats WHERE observed_at >= '2026-06-01' GROUP BY 1)
GROUP BY 1 ORDER BY 1;

-- 5. base of query 1: hours and rows in the window
SELECT count(DISTINCT date_trunc('hour', observed_at)) AS hours, count(*) AS rows_
FROM video_stats WHERE observed_at >= '2026-10-02' AND observed_at < '2026-10-30';
