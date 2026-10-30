-- uhrzeit: circular mean upload time 2026 (Berlin, Shorts included), share at minute :00, n in the room; smarterkram "vor dem ersten Kaffee"
WITH u AS (
  SELECT key, pub_berlin,
         (hour(pub_berlin) + minute(pub_berlin) / 60 + second(pub_berlin) / 3600) AS h
  FROM vv WHERE year(pub_berlin) = 2026
), c AS (
  SELECT key, count(*) AS uploads,
         avg(sin(2 * pi() * h / 24)) AS s, avg(cos(2 * pi() * h / 24)) AS co,
         avg((minute(pub_berlin) = 0)::int) AS on_hour,
         avg((minute(pub_berlin) = 0 AND second(pub_berlin) = 0)::int) AS on_hour_exact
  FROM u GROUP BY 1
)
, m AS (
  SELECT *, ((degrees(atan2(s, co)) / 15) + 24) % 24 AS mh FROM c
)
SELECT key, uploads, round(mh, 4) AS mean_hour,
       printf('%02d:%02d', (round(mh * 60)::int // 60) % 24, round(mh * 60)::int % 60) AS mean_hhmm,
       round(sqrt(s * s + co * co), 4) AS concentration,
       round(on_hour, 4) AS on_hour_share, round(on_hour_exact, 4) AS on_hour_sec0_share
FROM m
WHERE key IN ('jan_poertner','smart_home_more','alex_kly','spiel_und_zeug','simon42','smartrev','smartzeug',
              't_flow','smarterkram','smarthome_yourself','tristan','verdrahtet','flotomation','haus_automation','richard_polzer')
ORDER BY mean_hour;

-- n shown in the context line: uploads 2026 of the in-room channels with at least 10 uploads
WITH c AS (
  SELECT key, count(*) AS uploads FROM vv WHERE year(pub_berlin) = 2026
  AND key IN ('jan_poertner','smart_home_more','alex_kly','spiel_und_zeug','simon42','smartrev','smartzeug',
              't_flow','smarterkram','smarthome_yourself','tristan','verdrahtet','flotomation','haus_automation','richard_polzer')
  GROUP BY 1
)
SELECT sum(uploads) FILTER (WHERE uploads >= 10) AS n_ge10, sum(uploads) AS n_all,
       string_agg(key || '=' || uploads, ', ') FILTER (WHERE uploads < 10) AS below_10 FROM c;

-- earliest in the whole scene (39 channels, ≥ 10 uploads 2026): is smarterkram also the scene's earliest?
WITH u AS (SELECT key, (hour(pub_berlin) + minute(pub_berlin) / 60 + second(pub_berlin) / 3600) AS h FROM vv WHERE year(pub_berlin) = 2026),
c AS (SELECT key, count(*) n, avg(sin(2 * pi() * h / 24)) s, avg(cos(2 * pi() * h / 24)) co FROM u GROUP BY 1)
SELECT key, n, round(((degrees(atan2(s, co)) / 15) + 24) % 24, 2) AS mean_hour FROM c WHERE n >= 10 ORDER BY mean_hour LIMIT 4;

-- smarterkram 2026: distribution of upload hours (is "vor dem ersten Kaffee" a real morning habit?)
SELECT hour(pub_berlin) AS hour_berlin, count(*) AS uploads, sum(is_short::int) AS shorts
FROM vv WHERE key = 'smarterkram' AND year(pub_berlin) = 2026 GROUP BY 1 ORDER BY 1;
SELECT count(*) AS n, sum((hour(pub_berlin) < 9)::int) AS before_9, sum((hour(pub_berlin) BETWEEN 5 AND 9)::int) AS h5_to_9,
       median(hour(pub_berlin) + minute(pub_berlin) / 60) AS median_hour
FROM vv WHERE key = 'smarterkram' AND year(pub_berlin) = 2026;
