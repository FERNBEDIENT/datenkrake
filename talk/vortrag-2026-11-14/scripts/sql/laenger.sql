-- method: Median der Länge (duration_s) langer Videos je Veröffentlichungsjahr, 39 Kanäle; Premieren mitgezählt (YouTube markiert sie wie Livestreams), Livestreams über einer Stunde nicht; Jahre mit mindestens 40 Videos, das laufende Jahr bis zum Snapshot. Je Kanal Median ab 20 Videos. Vergleichsjahr nach Regel (base): das erste Jahr mit mindestens 10 Kanälen und 200 langen Videos; dazu derselbe Vergleich nur innerhalb derselben Kanäle (same_channel: Median der Faktoren je Kanal, Kanäle mit je mindestens 10 langen Videos in beiden Jahren). factor_vs_2014 vergleicht mit 2014 (72 Videos von 2 Kanälen) und zeigt vor allem, dass neue Kanäle dazukamen.
CREATE TEMP TABLE _l AS
SELECT key, year(pub_local) AS year, duration_s
FROM v WHERE NOT short AND duration_s IS NOT NULL AND NOT (live AND duration_s >= 3600);
-- @series
SELECT year, count(*) AS videos, median(duration_s) / 60.0 AS median_min,
       avg((duration_s < 300)::INT) AS share_under_5min,
       count(*) FILTER (WHERE duration_s >= 1200) AS videos_20min_plus
FROM _l GROUP BY 1 HAVING count(*) >= 40 ORDER BY 1;
-- @rows
SELECT key AS ch, count(*) AS videos, median(duration_s) / 60.0 AS median_min
FROM _l GROUP BY 1 HAVING count(*) >= 20 ORDER BY median_min DESC, ch;
-- @values
WITH y AS (SELECT year, median(duration_s) AS med FROM _l GROUP BY 1 HAVING count(*) >= 40)
SELECT (SELECT min(year) FROM y) AS first_year,
       (SELECT med / 60.0 FROM y ORDER BY year LIMIT 1) AS first_year_median_min,
       (SELECT max(year) FROM y) AS last_year,
       (SELECT med / 60.0 FROM y ORDER BY year DESC LIMIT 1) AS last_year_median_min,
       (SELECT med FROM y ORDER BY year DESC LIMIT 1) / (SELECT med FROM y ORDER BY year LIMIT 1) AS factor,
       (SELECT med / 60.0 FROM y WHERE year = 2014) AS median_2014_min,
       (SELECT med FROM y ORDER BY year DESC LIMIT 1) / (SELECT med FROM y WHERE year = 2014) AS factor_vs_2014,
       (SELECT avg((duration_s < 300)::INT) FROM _l WHERE year = 2014) AS share_under_5min_2014,
       (SELECT avg((duration_s < 300)::INT) FROM _l WHERE year = (SELECT max(year) FROM y)) AS share_under_5min_last_year,
       (SELECT count(*) FROM _l) AS n,
       (SELECT make_date(min(year), 1, 1) FROM y) AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to;
-- @values base
-- base year by rule instead of by hand: the first year with at least 10 channels and 200 long videos
WITH y AS (SELECT year, count(*) AS videos, count(DISTINCT key) AS channels, median(duration_s) AS med FROM _l GROUP BY 1),
b AS (SELECT min(year) AS year FROM y WHERE channels >= 10 AND videos >= 200),
cur AS (SELECT max(year) AS year FROM y WHERE videos >= 40)
SELECT b.year AS base_year,
       (SELECT videos FROM y WHERE year = b.year) AS base_year_videos,
       (SELECT channels FROM y WHERE year = b.year) AS base_year_channels,
       (SELECT med / 60.0 FROM y WHERE year = b.year) AS base_year_median_min,
       cur.year AS last_year,
       (SELECT med / 60.0 FROM y WHERE year = cur.year) AS last_year_median_min,
       (SELECT med FROM y WHERE year = cur.year) / (SELECT med FROM y WHERE year = b.year) AS factor_vs_base
FROM b, cur;
-- @values same_channel
-- the same channels in the base year and now: median over channels of (median now / median in the base year),
-- channels with at least 10 long videos in both years
WITH y AS (SELECT year, count(*) AS videos, count(DISTINCT key) AS channels FROM _l GROUP BY 1),
b AS (SELECT min(year) AS year FROM y WHERE channels >= 10 AND videos >= 200),
cur AS (SELECT max(year) AS year FROM y WHERE videos >= 40),
c AS (SELECT key,
             median(duration_s) FILTER (WHERE year = (SELECT year FROM b)) AS m0, count(*) FILTER (WHERE year = (SELECT year FROM b)) AS n0,
             median(duration_s) FILTER (WHERE year = (SELECT year FROM cur)) AS m1, count(*) FILTER (WHERE year = (SELECT year FROM cur)) AS n1
      FROM _l GROUP BY 1)
SELECT (SELECT year FROM b) AS base_year, (SELECT year FROM cur) AS last_year, 10 AS min_videos,
       count(*) AS channels, median(m1 / m0) AS median_factor,
       count(*) FILTER (WHERE m1 > m0) AS channels_longer
FROM c WHERE n0 >= 10 AND n1 >= 10;
-- @values
SELECT 40 AS min_videos_year, 20 AS min_videos_channel, 3600 AS live_max_s;
-- @rows same_channel_rows
-- the channels behind values.same_channel, one row each: median length in the base year and now
WITH y AS (SELECT year, count(*) AS videos, count(DISTINCT key) AS channels FROM _l GROUP BY 1),
b AS (SELECT min(year) AS year FROM y WHERE channels >= 10 AND videos >= 200),
cur AS (SELECT max(year) AS year FROM y WHERE videos >= 40),
c AS (SELECT key,
             median(duration_s) FILTER (WHERE year = (SELECT year FROM b)) AS m0, count(*) FILTER (WHERE year = (SELECT year FROM b)) AS n0,
             median(duration_s) FILTER (WHERE year = (SELECT year FROM cur)) AS m1, count(*) FILTER (WHERE year = (SELECT year FROM cur)) AS n1
      FROM _l GROUP BY 1)
SELECT key AS ch, n0 AS videos_base, m0 / 60.0 AS median_base_min, n1 AS videos_last, m1 / 60.0 AS median_last_min, m1 / m0 AS factor
FROM c WHERE n0 >= 10 AND n1 >= 10 ORDER BY factor DESC, ch;
