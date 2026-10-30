-- 1. How many new rows the Datenkrake writes during a 40-minute talk on a Saturday
--    evening (video_stats + channel_stats, all 47 channels, because the collector does
--    not care about the kiosk filter). Good slot 19:00-19:40 UTC, slow slot 18:00-18:40 UTC.
SET TimeZone='UTC';

WITH w AS (
  SELECT d, slot, d + t AS t0
  FROM (VALUES (DATE '2026-09-12'),(DATE '2026-09-19'),(DATE '2026-09-26'),(DATE '2026-10-03'),
               (DATE '2026-10-10'),(DATE '2026-10-17'),(DATE '2026-10-24')) s(d)
  CROSS JOIN (VALUES ('good', TIME '19:00:00'), ('slow', TIME '18:00:00')) k(slot, t)),
vs AS (SELECT w.d, w.slot, count(*) n FROM w JOIN video_stats s
         ON s.observed_at > w.t0 AND s.observed_at <= w.t0 + INTERVAL 40 MINUTE GROUP BY 1, 2),
cs AS (SELECT w.d, w.slot, count(*) n FROM w JOIN channel_stats s
         ON s.observed_at > w.t0 AND s.observed_at <= w.t0 + INTERVAL 40 MINUTE GROUP BY 1, 2)
SELECT w.d, w.slot, coalesce(vs.n, 0) AS video_rows, coalesce(cs.n, 0) AS channel_rows,
       coalesce(vs.n, 0) + coalesce(cs.n, 0) AS total_rows,
       round((coalesce(vs.n, 0) + coalesce(cs.n, 0)) / 40.0, 1) AS rows_per_minute
FROM w LEFT JOIN vs ON vs.d = w.d AND vs.slot = w.slot LEFT JOIN cs ON cs.d = w.d AND cs.slot = w.slot
ORDER BY w.slot, w.d;

-- 2. Second way to the "Andreas' video of the morning" rate: views of the same-day
--    Spiel und Zeug long-form video from the last poll before 18:00 UTC to the last
--    poll before 21:00 UTC, per hour (Berlin 19-22 Uhr on 14.11.; spans the slow hours).
WITH sat AS (
  SELECT v.id, v.published_at, v.published_at::date AS d, v.title
  FROM videos v
  WHERE v.channel_id = 'UCM1jNA8DM90LE4ywxBe8RmA' AND NOT v.is_short
    AND dayofweek(v.published_at) = 6 AND v.published_at >= '2026-08-24'),
e AS (
  SELECT sat.d, sat.id, sat.title,
         arg_max(s.views, s.observed_at) FILTER (WHERE s.observed_at <= sat.d + TIME '18:00:00') AS v18,
         max(s.observed_at)              FILTER (WHERE s.observed_at <= sat.d + TIME '18:00:00') AS o18,
         arg_max(s.views, s.observed_at) FILTER (WHERE s.observed_at <= sat.d + TIME '21:00:00') AS v21,
         max(s.observed_at)              FILTER (WHERE s.observed_at <= sat.d + TIME '21:00:00') AS o21,
         arg_max(s.likes, s.observed_at) FILTER (WHERE s.observed_at <= sat.d + TIME '18:00:00') AS l18,
         arg_max(s.likes, s.observed_at) FILTER (WHERE s.observed_at <= sat.d + TIME '21:00:00') AS l21
  FROM sat JOIN video_stats s ON s.video_id = sat.id AND s.observed_at <= sat.d + TIME '21:00:00'
  GROUP BY 1, 2, 3)
SELECT d, id, left(title, 50) AS title, v18, v21, o18, o21,
       round((v21 - v18) / (epoch(o21 - o18) / 3600.0)) AS views_per_hour,
       round((v21 - v18) / (epoch(o21 - o18) / 60.0)) AS views_per_minute,
       round((l21 - l18) / (epoch(o21 - o18) / 3600.0)) AS likes_per_hour
FROM e ORDER BY d;
