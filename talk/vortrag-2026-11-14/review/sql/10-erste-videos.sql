-- erste-videos: oldest public video per visible channel (Berlin date), the next video and the gap
WITH r AS (
  SELECT key, id, title, pub_berlin,
         row_number() OVER (PARTITION BY key ORDER BY published_at, id) AS rn
  FROM vv)
SELECT a.key, a.pub_berlin::date AS first_date, a.title, b.pub_berlin AS second_ts,
       date_diff('day', a.pub_berlin::date, b.pub_berlin::date) AS days_to_second
FROM r a LEFT JOIN r b ON b.key = a.key AND b.rn = 2
WHERE a.rn = 1
ORDER BY first_date;
-- Tristan: the first five videos, to check "nächstes Video erst 2021"
SELECT id, title, published_at, pub_berlin, is_short FROM vv WHERE key = 'tristan' ORDER BY published_at LIMIT 5;
-- room default (15 creators): oldest first video among them
SELECT key, min(pub_berlin)::date AS first_date FROM vv
WHERE key IN ('alex_kly','flotomation','haus_automation','jan_poertner','richard_polzer','simon42','smart_home_more',
              'smarterkram','smarthome_yourself','smartrev','smartzeug','spiel_und_zeug','t_flow','tristan','verdrahtet')
GROUP BY key ORDER BY first_date;
