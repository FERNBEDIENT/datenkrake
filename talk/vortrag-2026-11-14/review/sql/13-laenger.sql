-- laenger: median length of long-form videos per Berlin year under different exclusion rules; factor 2026 vs 2014
WITH base AS (
  SELECT year(pub_berlin) AS yr, duration_s, was_livestream
  FROM vv WHERE NOT is_short AND duration_s IS NOT NULL)
SELECT yr,
       count(*) FILTER (WHERE NOT (was_livestream AND duration_s > 3600)) AS n_deck_rule,
       round(median(duration_s) FILTER (WHERE NOT (was_livestream AND duration_s > 3600)) / 60, 4) AS med_min_deck_rule,
       round(median(duration_s) / 60, 4) AS med_min_all_long,
       round(median(duration_s) FILTER (WHERE NOT was_livestream) / 60, 4) AS med_min_no_live_flag,
       round(median(duration_s) FILTER (WHERE duration_s <= 3600) / 60, 4) AS med_min_max_1h
FROM base GROUP BY yr ORDER BY yr;
-- long-form videos without duration (should be ~0)
SELECT count(*) AS long_without_duration FROM vv WHERE NOT is_short AND duration_s IS NULL;
-- factor 2026 / 2014, / 2013, / 2015 under the deck rule
WITH m AS (
  SELECT year(pub_berlin) AS yr, median(duration_s) AS med
  FROM vv WHERE NOT is_short AND duration_s IS NOT NULL AND NOT (was_livestream AND duration_s > 3600)
  GROUP BY 1)
SELECT (SELECT med FROM m WHERE yr = 2026) / (SELECT med FROM m WHERE yr = 2014) AS f_2014,
       (SELECT med FROM m WHERE yr = 2026) / (SELECT med FROM m WHERE yr = 2013) AS f_2013,
       (SELECT med FROM m WHERE yr = 2026) / (SELECT med FROM m WHERE yr = 2015) AS f_2015;
-- who makes up 2014: channel mix
SELECT key, count(*) AS n, round(median(duration_s) / 60, 2) AS med_min
FROM vv WHERE NOT is_short AND year(pub_berlin) = 2014 GROUP BY 1 ORDER BY n DESC;
-- n over the years shown (2014..2026) vs. 2013..2026 vs all
SELECT count(*) FILTER (WHERE year(pub_berlin) >= 2013) AS n_from_2013, count(*) FILTER (WHERE year(pub_berlin) >= 2014) AS n_from_2014, count(*) AS n_all
FROM vv WHERE NOT is_short AND duration_s IS NOT NULL AND NOT (was_livestream AND duration_s > 3600);
