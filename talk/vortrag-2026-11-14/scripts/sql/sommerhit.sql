-- method: Lange Videos der 39 Kanäle, veröffentlicht vor dem 01.06.2024: Aufrufe zwischen der ersten und der letzten Messung bis 30.06.2026 (ältere Videos wurden danach nicht mehr abgefragt, also rund ein Monat Frühsommer), höchstens ein Wert je Video; Fehlmessungen mit 0 Aufrufen ausgelassen. Platzhalter, bis ein Saison-Fund der Kandidaten vorliegt.
CREATE TEMP TABLE _g AS
SELECT v.key, v.id, v.title, v.pub_local::DATE AS published,
       min(s.observed_at) AS t0, max(s.observed_at) AS t1,
       arg_min(s.views, s.observed_at) AS v0, arg_max(s.views, s.observed_at) AS v1
FROM v JOIN video_stats s ON s.video_id = v.id
WHERE NOT v.short AND v.pub_local < TIMESTAMP '2024-06-01'
  AND s.observed_at < TIMESTAMP '2026-07-01' AND s.views > 0
GROUP BY 1, 2, 3, 4;
-- @rows
SELECT key AS ch, id AS video_id, title, published, v1 - v0 AS gained, date_diff('day', t0, t1) AS days
FROM _g ORDER BY gained DESC, video_id LIMIT 10;
-- @values
SELECT count(*) AS n, median(v1 - v0) AS median_gained, median(date_diff('day', t0, t1)) AS median_days,
       (SELECT (v1 - v0) FROM _g ORDER BY v1 - v0 DESC, id LIMIT 1) / (SELECT (v1 - v0) FROM _g ORDER BY v1 - v0 DESC, id LIMIT 1 OFFSET 1) AS first_vs_second,
       berlin(min(t0))::DATE AS window_from, berlin(max(t1))::DATE AS window_to
FROM _g;
