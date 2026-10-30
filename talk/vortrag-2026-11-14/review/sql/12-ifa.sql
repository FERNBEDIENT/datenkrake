-- ifa: Jan Pörtner uploads per Berlin day in Sept 2026; biggest channel-days overall (39 channels); timestamp check of the record day
SELECT pub_berlin::date AS day, count(*) AS uploads, sum(is_short::int) AS shorts
FROM vv WHERE key = 'jan_poertner' AND pub_berlin >= '2026-09-01' AND pub_berlin < '2026-10-01'
GROUP BY 1 ORDER BY 1;
-- biggest channel-days overall
SELECT key, pub_berlin::date AS day, count(*) AS uploads, sum(is_short::int) AS shorts
FROM vv GROUP BY 1, 2 ORDER BY uploads DESC LIMIT 6;
-- best day per channel, top 4 channels ("Platz 2" = second channel or second day?)
SELECT key, max(n) AS best_day FROM (SELECT key, pub_berlin::date d, count(*) n FROM vv GROUP BY 1, 2) GROUP BY 1 ORDER BY 2 DESC LIMIT 4;
-- the 63: are the publish times real (distinct) or a placeholder? when were they first seen?
SELECT count(*) AS n, count(DISTINCT published_at) AS distinct_ts, min(pub_berlin) AS first_ts, max(pub_berlin) AS last_ts,
       min(first_seen_at) AS first_seen_min, max(first_seen_at) AS first_seen_max
FROM vv WHERE key = 'jan_poertner' AND pub_berlin::date = DATE '2026-09-07';
SELECT strftime(pub_berlin, '%H') AS hour_berlin, count(*) AS n FROM vv
WHERE key = 'jan_poertner' AND pub_berlin::date = DATE '2026-09-07' GROUP BY 1 ORDER BY 1;
-- a few titles of that day
SELECT pub_berlin, title FROM vv WHERE key = 'jan_poertner' AND pub_berlin::date = DATE '2026-09-07' ORDER BY pub_berlin LIMIT 8;
-- SmartHütte's record day: same check
SELECT count(*) AS n, count(DISTINCT published_at) AS distinct_ts, sum(is_short::int) AS shorts, min(pub_berlin), max(pub_berlin)
FROM vv WHERE key = 'smarthuette' AND pub_berlin::date = DATE '2026-02-24';
