-- 1. Advent calendars as a format: daily door-videos 1-24 December, per channel and year.
-- 2. Second way to the Christmas timing in S02: current titles only (videos.title), a
--    plain LIKE instead of the regex, median by season.
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

CREATE OR REPLACE TEMP VIEW vb AS
SELECT v.*, vis.title AS ch, timezone('Europe/Berlin', v.published_at::timestamptz)::timestamp AS pb
FROM videos v JOIN vis ON vis.id = v.channel_id;

SELECT ch, year(pb) AS y, count(*) AS videos, count(*) FILTER (WHERE is_short) AS shorts,
       count(DISTINCT day(pb)) AS distinct_days, min(pb)::date AS first_d, max(pb)::date AS last_d
FROM vb
WHERE lower(title) LIKE '%adventskalender%' AND month(pb) = 12 AND day(pb) <= 24
GROUP BY 1, 2 HAVING count(*) >= 5 ORDER BY 2, 1;

WITH x AS (
  SELECT id, pb, CASE WHEN month(pb) >= 8 THEN year(pb) ELSE year(pb) - 1 END AS season
  FROM vb
  WHERE (lower(title) LIKE '%weihnacht%' OR lower(title) LIKE '%christmas%'
         OR lower(title) LIKE '%advent%' OR lower(title) LIKE '%nikolaus%')
    AND month(pb) >= 8)
SELECT season, count(*) AS videos, min(pb)::date AS first_d,
       strftime(make_date(season, 1, 1) + to_days(CAST(median(dayofyear(pb)) - 1 AS INTEGER)), '%d.%m.') AS median_day,
       count(*) FILTER (WHERE pb < make_date(season, 11, 1)) AS before_november
FROM x WHERE season >= 2019 GROUP BY 1 ORDER BY 1;
