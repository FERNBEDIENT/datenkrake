-- acht-minuten: long-form videos since 2022 by length, 8:00-8:29 vs 7:30-7:59, n in the 6:00-10:00 window
WITH v AS (SELECT duration_s FROM vv WHERE NOT is_short AND duration_s IS NOT NULL AND year(pub_berlin) >= 2022)
SELECT count(*) FILTER (WHERE duration_s BETWEEN 480 AND 509) AS s_8_00_8_29,
       count(*) FILTER (WHERE duration_s BETWEEN 450 AND 479) AS s_7_30_7_59,
       round(count(*) FILTER (WHERE duration_s BETWEEN 480 AND 509) / count(*) FILTER (WHERE duration_s BETWEEN 450 AND 479), 4) AS ratio,
       count(*) FILTER (WHERE duration_s BETWEEN 360 AND 599) AS n_6_00_9_59,
       count(*) AS n_all_long_since_2022,
       count(*) FILTER (WHERE duration_s = 480) AS exactly_8_00
FROM v;
-- one step further out: 8:30-8:59 vs 7:00-7:29, and mean per 10-s bin below and above 8:00 (step or peak?)
WITH v AS (SELECT duration_s FROM vv WHERE NOT is_short AND duration_s IS NOT NULL AND year(pub_berlin) >= 2022)
SELECT count(*) FILTER (WHERE duration_s BETWEEN 420 AND 449) AS s_7_00_7_29,
       count(*) FILTER (WHERE duration_s BETWEEN 510 AND 539) AS s_8_30_8_59,
       round(count(*) FILTER (WHERE duration_s BETWEEN 360 AND 479) / 12.0, 1) AS per_bin_6_00_7_59,
       round(count(*) FILTER (WHERE duration_s BETWEEN 480 AND 599) / 12.0, 1) AS per_bin_8_00_9_59
FROM v;
-- the bars (10-second bins)
SELECT (duration_s // 10) * 10 AS bin_s, count(*) AS videos
FROM vv WHERE NOT is_short AND duration_s BETWEEN 360 AND 599 AND year(pub_berlin) >= 2022
GROUP BY 1 ORDER BY 1;
-- before the 8-minute rule (up to 2019)
SELECT count(*) FILTER (WHERE duration_s BETWEEN 480 AND 509) AS s_8_00_8_29,
       count(*) FILTER (WHERE duration_s BETWEEN 450 AND 479) AS s_7_30_7_59
FROM vv WHERE NOT is_short AND year(pub_berlin) <= 2019;
