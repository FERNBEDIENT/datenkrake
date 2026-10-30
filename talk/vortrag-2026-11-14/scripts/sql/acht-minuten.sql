-- method: Lange Videos (ohne Shorts, Premieren und Livestreams mitgezählt) je 10-Sekunden-Klasse zwischen 6:00 und 10:00 Minuten, ab 2022 gegen bis 2019; Verhältnis = Videos mit 8:00 bis 8:29 zu Videos mit 7:30 bis 7:59, ab 2022. Ab acht Minuten erlaubt YouTube Werbung mitten im Video.
CREATE TEMP TABLE _d AS
SELECT duration_s,
       CASE WHEN pub_local < TIMESTAMP '2020-01-01' THEN 'bis_2019'
            WHEN pub_local >= TIMESTAMP '2022-01-01' THEN 'ab_2022' END AS period
FROM v WHERE NOT short AND duration_s IS NOT NULL;
-- @series
WITH bins AS (SELECT range AS bin_s FROM range(360, 600, 10))
SELECT b.bin_s,
       count(d.duration_s) FILTER (WHERE d.period = 'ab_2022') AS ab_2022,
       count(d.duration_s) FILTER (WHERE d.period = 'bis_2019') AS bis_2019
FROM bins b LEFT JOIN _d d ON d.duration_s >= b.bin_s AND d.duration_s < b.bin_s + 10
GROUP BY 1 ORDER BY 1;
-- @values
SELECT count(*) FILTER (WHERE period = 'ab_2022' AND duration_s BETWEEN 480 AND 509) AS from_8_00_to_8_29,
       count(*) FILTER (WHERE period = 'ab_2022' AND duration_s BETWEEN 450 AND 479) AS from_7_30_to_7_59,
       count(*) FILTER (WHERE period = 'ab_2022' AND duration_s BETWEEN 480 AND 509)
         / count(*) FILTER (WHERE period = 'ab_2022' AND duration_s BETWEEN 450 AND 479) AS ratio,
       count(*) FILTER (WHERE period = 'bis_2019' AND duration_s BETWEEN 480 AND 509)
         / count(*) FILTER (WHERE period = 'bis_2019' AND duration_s BETWEEN 450 AND 479) AS ratio_bis_2019,
       count(*) FILTER (WHERE period = 'ab_2022' AND duration_s = 480) AS exactly_8_00,
       count(*) FILTER (WHERE period = 'ab_2022' AND duration_s IN (481, 482)) AS at_8_01_or_8_02,
       480 AS midroll_threshold_s,
       count(*) FILTER (WHERE period = 'ab_2022' AND duration_s BETWEEN 360 AND 599) AS n,
       DATE '2022-01-01' AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to
FROM _d;
