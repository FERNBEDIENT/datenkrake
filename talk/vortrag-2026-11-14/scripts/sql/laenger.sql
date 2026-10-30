-- method: Median der Länge (duration_s) langer Videos je Veröffentlichungsjahr, 39 Kanäle; Premieren mitgezählt (YouTube markiert sie wie Livestreams), Livestreams über einer Stunde nicht; Jahre mit mindestens 40 Videos, das laufende Jahr bis zum Snapshot. Je Kanal Median ab 20 Videos.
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
