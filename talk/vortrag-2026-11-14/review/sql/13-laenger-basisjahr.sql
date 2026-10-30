-- laenger: how many channels stand behind each year's median (is 2014 a fair base year?), and the factor against each year
WITH l AS (
  SELECT key, year(pub_berlin) AS yr, duration_s
  FROM vv WHERE NOT is_short AND duration_s IS NOT NULL AND NOT (was_livestream AND duration_s >= 3600)),
y AS (
  SELECT yr, count(*) AS n, count(DISTINCT key) AS channels,
         max(cnt) AS biggest_channel_n, median(duration_s) AS med
  FROM l JOIN (SELECT key, yr, count(*) AS cnt FROM l GROUP BY 1, 2) c USING (key, yr)
  GROUP BY yr)
SELECT yr, n, channels, round(biggest_channel_n / n, 2) AS share_biggest_channel, round(med / 60, 2) AS med_min,
       round((SELECT med FROM y WHERE yr = 2026) / med, 2) AS factor_2026_vs_year
FROM y WHERE yr BETWEEN 2013 AND 2026 ORDER BY yr;
-- within-channel check: channels with long-form videos in both 2019 and 2026, median of their own factor
WITH l AS (
  SELECT key, year(pub_berlin) AS yr, duration_s
  FROM vv WHERE NOT is_short AND duration_s IS NOT NULL AND NOT (was_livestream AND duration_s >= 3600)),
m AS (SELECT key, yr, median(duration_s) AS med, count(*) AS n FROM l GROUP BY 1, 2)
SELECT count(*) AS channels, round(median(b.med / a.med), 2) AS median_factor_2019_to_2026
FROM m a JOIN m b ON a.key = b.key AND a.yr = 2019 AND b.yr = 2026 WHERE a.n >= 10 AND b.n >= 10;
