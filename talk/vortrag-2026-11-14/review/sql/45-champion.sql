-- champion: FERNBEDIENT subscriber series (daily max), growth per 30 days and rank, uploads per week and rank, time for 100 subs of simon42 / Spiel und Zeug
-- quiet: daily max subscribers per channel and Berlin day
CREATE OR REPLACE TEMP VIEW subs_day AS
SELECT k.key, (s.observed_at::timestamptz AT TIME ZONE 'Europe/Berlin')::date AS day,
       max(s.subscribers) AS smax, arg_max(s.subscribers, s.observed_at) AS slast, count(*) AS n
FROM channel_stats s JOIN vch k ON k.channel_id = s.channel_id
WHERE s.subscribers IS NOT NULL
GROUP BY 1, 2;

-- 1. FERNBEDIENT series: first/last day, first/last value, days with a measurement, missing days
SELECT min(day) AS first_day, max(day) AS last_day, count(*) AS days_measured,
       (max(day) - min(day) + 1) - count(*) AS days_missing,
       arg_min(smax, day) AS first_val, arg_max(smax, day) AS last_val, max(smax) AS max_val
FROM subs_day WHERE key = 'fernbedient';

-- 2. the gaps in the FERNBEDIENT series
SELECT day AS before_gap, next_day AS after_gap, next_day - day - 1 AS missing_days
FROM (SELECT day, lead(day) OVER (ORDER BY day) AS next_day FROM subs_day WHERE key = 'fernbedient')
WHERE next_day - day > 1;

-- 3. values around the upload days and the last change of the count
SELECT day, smax FROM subs_day WHERE key = 'fernbedient'
  AND day IN (DATE '2026-06-28', DATE '2026-07-23', DATE '2026-07-24', DATE '2026-08-06', DATE '2026-08-07', DATE '2026-10-17', DATE '2026-10-18', DATE '2026-10-19', DATE '2026-10-30')
ORDER BY day;
SELECT max(s.observed_at) AS last_poll_with_other_value
FROM channel_stats s JOIN vch k ON k.channel_id = s.channel_id
WHERE k.key = 'fernbedient' AND s.subscribers <> 103;

-- 4. growth per 30 days, kiosk style: (last / first)^(30 / days) - 1 over the whole capture,
--    daily max as the value of a day; channels with >= 4 days and >= 7 days span
WITH g AS (
  SELECT key, min(day) AS d0, max(day) AS d1, count(*) AS ndays,
         arg_min(smax, day) AS v0, arg_max(smax, day) AS v1
  FROM subs_day GROUP BY key
)
SELECT key, d0, d1, d1 - d0 AS span_days, v0, v1,
       round(pow(v1::double / v0, 30.0 / (d1 - d0)) - 1, 4) AS per_30d,
       rank() OVER (ORDER BY pow(v1::double / v0, 30.0 / (d1 - d0)) DESC) AS rnk,
       count(*) OVER () AS n_channels
FROM g WHERE ndays >= 4 AND d1 - d0 >= 7 AND v0 > 0
ORDER BY per_30d DESC LIMIT 6;

-- 5. same growth, but all channels on FERNBEDIENT's window 28.06.–30.10. (common start day)
WITH g AS (
  SELECT key, arg_min(smax, day) AS v0, arg_max(smax, day) AS v1, min(day) AS d0, max(day) AS d1
  FROM subs_day WHERE day BETWEEN DATE '2026-06-28' AND DATE '2026-10-30' GROUP BY key
)
SELECT key, d0, d1, v0, v1, v1 - v0 AS gain,
       round(pow(v1::double / v0, 30.0 / (d1 - d0)) - 1, 4) AS per_30d,
       round((d1 - d0) * 24.0 / ((v1 - v0) / 100.0), 1) AS hours_for_100
FROM g WHERE v0 > 0 ORDER BY per_30d DESC LIMIT 5;

-- 6. time for FERNBEDIENT's gain (100 subs) in the same window, the two creators shown on the slide
WITH g AS (
  SELECT key, arg_min(smax, day) AS v0, arg_max(smax, day) AS v1, min(day) AS d0, max(day) AS d1
  FROM subs_day WHERE day BETWEEN DATE '2026-06-28' AND DATE '2026-10-30' GROUP BY key
)
SELECT key, d0, d1, v0, v1, v1 - v0 AS gain,
       round((d1 - d0) * 24.0 * 100 / (v1 - v0), 2) AS hours_for_100,
       round((d1 - d0 + 1) * 24.0 * 100 / (v1 - v0), 2) AS hours_for_100_incl_days
FROM g WHERE key IN ('simon42', 'spiel_und_zeug', 'smarthomefox', 'fernbedient') ORDER BY hours_for_100;

-- 7. uploads per week, kiosk formula (uploads - 1) / weeks between first and last upload, all history
WITH u AS (
  SELECT key, count(*) AS uploads, min(published_at) AS f, max(published_at) AS l FROM vv GROUP BY key
)
SELECT key, uploads, round((uploads - 1) / (epoch(l - f) / 604800.0), 4) AS per_week,
       rank() OVER (ORDER BY (uploads - 1) / (epoch(l - f) / 604800.0) DESC) AS rnk
FROM u ORDER BY per_week DESC LIMIT 5;

-- 8. uploads per week up to the snapshot instead of up to the last upload
--    (a) over each channel's whole history, (b) since FERNBEDIENT's first upload 24.07.2026
WITH u AS (
  SELECT key, count(*) AS uploads, min(published_at) AS f FROM vv GROUP BY key
), w AS (
  SELECT key, count(*) AS uploads_since FROM vv WHERE published_at >= TIMESTAMP '2026-07-24 13:00:00' GROUP BY key
)
SELECT u.key, round(u.uploads / (epoch(TIMESTAMP '2026-10-30 03:09:50' - u.f) / 604800.0), 3) AS per_week_to_snapshot,
       rank() OVER (ORDER BY u.uploads / (epoch(TIMESTAMP '2026-10-30 03:09:50' - u.f) / 604800.0) DESC) AS rnk_a,
       coalesce(w.uploads_since, 0) AS uploads_since_24_07,
       round(coalesce(w.uploads_since, 0) / (epoch(TIMESTAMP '2026-10-30 03:09:50' - TIMESTAMP '2026-07-24 13:00:00') / 604800.0), 3) AS per_week_since_24_07,
       rank() OVER (ORDER BY coalesce(w.uploads_since, 0) DESC) AS rnk_b
FROM u LEFT JOIN w USING (key)
ORDER BY (u.key = 'fernbedient') DESC, per_week_since_24_07 DESC LIMIT 8;
