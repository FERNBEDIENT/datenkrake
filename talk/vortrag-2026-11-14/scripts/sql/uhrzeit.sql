-- method: Alle Uploads (lange Videos und Shorts) des laufenden Jahres in Berliner Zeit, je Kanal ab 10 Uploads im Jahr (Kanäle darunter fehlen): zirkulärer Mittelwert der Uhrzeit (23:50 und 00:10 mitteln zu Mitternacht), Anteil zur vollen Stunde (on_hour_share: Minute null, beliebige Sekunde, ein Hinweis auf geplante Veröffentlichung; on_hour_exact_share: genau :00:00) und Anteil am Wochenende. Upload-Tag: wie im Kiosk der Rang jedes langen Videos nach Aufrufen innerhalb von Kanal und Jahr (Perzentil, ohne Livestreams), gemittelt je Wochentag; Spanne zwischen bestem und schlechtestem Wochentag. Die Aufrufzahlen älterer Videos sind zuletzt im Sommer gemessen, der Rang bleibt innerhalb eines Jahres trotzdem vergleichbar.
CREATE TEMP TABLE _u AS
SELECT key, pub_local, (hour(pub_local) * 3600 + minute(pub_local) * 60 + second(pub_local)) / 86400.0 AS frac
FROM v WHERE year(pub_local) = year(berlin((SELECT ts FROM snap)));
-- @rows
WITH c AS (
  SELECT key, count(*) AS n, avg(sin(2 * pi() * frac)) AS s, avg(cos(2 * pi() * frac)) AS c,
         avg((minute(pub_local) = 0)::INT) AS on_hour_share,
         avg((minute(pub_local) = 0 AND second(pub_local) = 0)::INT) AS on_hour_exact_share,
         avg((isodow(pub_local) >= 6)::INT) AS weekend_share
  FROM _u GROUP BY 1 HAVING count(*) >= 10)
SELECT key AS ch, n AS uploads,
       ((atan2(s, c) / (2 * pi()) * 24) + 24) % 24 AS mean_hour,
       sqrt(s * s + c * c) AS concentration,
       on_hour_share, on_hour_exact_share, weekend_share
FROM c ORDER BY mean_hour, ch;
CREATE TEMP TABLE _r AS
SELECT v.key, year(v.pub_local) AS yr, isodow(v.pub_local) AS dow,
       100 * percent_rank() OVER (PARTITION BY v.key, year(v.pub_local) ORDER BY m.views) AS pct,
       count(*) OVER (PARTITION BY v.key, year(v.pub_local)) AS n_cy
FROM v JOIN vmax m ON m.video_id = v.id
WHERE NOT v.short AND NOT v.live AND m.views > 0;
-- @series weekday_score
SELECT dow, ['Mo','Di','Mi','Do','Fr','Sa','So'][dow] AS label, avg(pct) AS mean_percentile, count(*) AS videos
FROM _r WHERE n_cy >= 5 GROUP BY 1, 2 ORDER BY 1;
-- @values
WITH w AS (SELECT dow, avg(pct) AS score, count(*) AS n FROM _r WHERE n_cy >= 5 GROUP BY 1 HAVING count(*) >= 8)
SELECT max(score) - min(score) AS weekday_spread_points,
       first(dow ORDER BY score DESC, dow) AS best_dow, first(dow ORDER BY score, dow) AS worst_dow,
       (SELECT count(*) FROM _u) AS n,
       (SELECT min(pub_local)::DATE FROM _u) AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to
FROM w;
-- @values
SELECT 10 AS min_uploads, year(berlin((SELECT ts FROM snap))) AS year;
