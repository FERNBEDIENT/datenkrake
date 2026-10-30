-- method: Ältestes noch öffentliches Video je Kanal in der Videoliste (Veröffentlichung in Berliner Zeit); „durchgehend dabei seit“ = erstes Video nach der letzten Pause von mehr als einem Jahr.
CREATE TEMP TABLE _o AS
SELECT key, id, title, pub_local,
       lead(pub_local) OVER (PARTITION BY key ORDER BY published_at, id) AS next_pub,
       row_number() OVER (PARTITION BY key ORDER BY published_at, id) AS rn
FROM v;
-- @rows
WITH gaps AS (
  SELECT key, max(next_pub) FILTER (WHERE date_diff('day', pub_local, next_pub) > 365) AS restart
  FROM _o GROUP BY 1
)
SELECT o.key AS ch, o.pub_local::DATE AS first_date, o.id AS video_id, o.title,
       o.next_pub::DATE AS second_date,
       date_diff('day', o.pub_local, o.next_pub) AS days_to_second,
       coalesce(g.restart, o.pub_local)::DATE AS continuous_since
FROM _o o JOIN gaps g USING (key)
WHERE o.rn = 1
ORDER BY o.pub_local, ch;
-- @values
SELECT count(*) AS n FROM ch;
