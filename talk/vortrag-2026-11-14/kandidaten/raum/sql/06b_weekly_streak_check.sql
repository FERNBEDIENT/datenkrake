-- R06 check: list every calendar week in the two streaks and look for a week without an
-- upload (anti-join against generate_series), in UTC weeks this time instead of Berlin weeks.
WITH weeks AS (
  SELECT unnest(generate_series(DATE '2023-10-23', DATE '2026-10-26', INTERVAL 7 DAY))::date AS w),
up AS (
  SELECT DISTINCT date_trunc('week', published_at)::date AS w FROM videos
  WHERE channel_id = 'UCiU--5PKQOMdfMTG7dTKc7g')
SELECT 'simon42 2023-10-23..2026-10-26' AS span, count(*) AS weeks, count(*) FILTER (WHERE up.w IS NULL) AS weeks_without_upload
FROM weeks LEFT JOIN up USING (w);

WITH weeks AS (
  SELECT unnest(generate_series(DATE '2019-11-04', DATE '2022-12-19', INTERVAL 7 DAY))::date AS w),
up AS (
  SELECT DISTINCT date_trunc('week', published_at)::date AS w FROM videos
  WHERE channel_id = 'UCM1jNA8DM90LE4ywxBe8RmA')
SELECT 'Spiel und Zeug 2019-11-04..2022-12-19' AS span, count(*) AS weeks, count(*) FILTER (WHERE up.w IS NULL) AS weeks_without_upload
FROM weeks LEFT JOIN up USING (w);

-- the weeks just outside each streak really are empty
SELECT 'simon42 week before start' AS what, count(*) AS uploads FROM videos
WHERE channel_id = 'UCiU--5PKQOMdfMTG7dTKc7g'
  AND timezone('Europe/Berlin', published_at::timestamptz) >= TIMESTAMP '2023-10-16' AND timezone('Europe/Berlin', published_at::timestamptz) < TIMESTAMP '2023-10-23'
UNION ALL
SELECT 'Spiel und Zeug week after end', count(*) FROM videos
WHERE channel_id = 'UCM1jNA8DM90LE4ywxBe8RmA'
  AND timezone('Europe/Berlin', published_at::timestamptz) >= TIMESTAMP '2022-12-26' AND timezone('Europe/Berlin', published_at::timestamptz) < TIMESTAMP '2023-01-02';

-- smallest number of uploads in any week of simon42's streak (how close it came to breaking)
WITH up AS (
  SELECT date_trunc('week', timezone('Europe/Berlin', published_at::timestamptz))::date AS w, count(*) n,
         count(*) FILTER (WHERE NOT is_short) AS longform
  FROM videos WHERE channel_id = 'UCiU--5PKQOMdfMTG7dTKc7g' AND published_at >= '2023-10-22' GROUP BY 1)
SELECT min(n) AS min_uploads_in_a_week, count(*) FILTER (WHERE longform = 0) AS weeks_kept_alive_by_a_short_only FROM up;
