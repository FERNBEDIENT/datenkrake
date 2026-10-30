-- method: Angezeigte Abozahl von Richard Polzer, höchster Wert je Tag seit dem ersten Messtag (unter 1.000 zeigt YouTube die genaue Zahl); das Video mit „Serverschrank“ im Titel mit seinen Aufrufen je Tag (nach der Zählumstellung vom 24.08.2026, also nicht mit seinen älteren Videos vergleichbar). Vergleich: Aufrufe je Abo bei allen Videos der 39 Kanäle aus derselben Zeit (ab zwei Tagen vor dem Upload bis zum Snapshot, Abozahl am Tag vor dem Upload).
CREATE TEMP TABLE _vid AS
SELECT id, title, published_at, pub_local FROM v WHERE key = 'richard_polzer' AND title ILIKE '%serverschrank%'
ORDER BY published_at, id LIMIT 1;
CREATE TEMP TABLE _d AS SELECT day, subs FROM subs_day WHERE key = 'richard_polzer';
-- @series
SELECT day, subs FROM _d ORDER BY day;
-- @series views
SELECT s.observed_at::DATE AS day, max(s.views) AS views, max(s.likes) AS likes
FROM video_stats s WHERE s.video_id = (SELECT id FROM _vid) GROUP BY 1 ORDER BY 1;
-- @values
WITH up AS (SELECT pub_local::DATE AS d FROM _vid)
SELECT (SELECT id FROM _vid) AS video_id, (SELECT title FROM _vid) AS title, (SELECT d FROM up) AS published,
       (SELECT min(day) FROM _d) AS first_day,
       (SELECT subs FROM _d ORDER BY day LIMIT 1) AS subs_first_day,
       (SELECT subs FROM _d WHERE day = (SELECT d FROM up) - 1) AS subs_day_before,
       (SELECT subs FROM _d ORDER BY day DESC LIMIT 1) AS subs_last,
       (SELECT max(day) FROM _d) AS last_day,
       (SELECT subs FROM _d WHERE day = (SELECT d FROM up) - 1) - (SELECT subs FROM _d ORDER BY day LIMIT 1) AS gain_before,
       (SELECT subs FROM _d ORDER BY day DESC LIMIT 1) - (SELECT subs FROM _d WHERE day = (SELECT d FROM up) - 1) AS gain_after,
       date_diff('day', (SELECT d FROM up) - 1, (SELECT max(day) FROM _d)) AS days_after,
       (SELECT count(DISTINCT subs) FROM _d WHERE day >= DATE '2026-09-01' AND day < (SELECT d FROM up)) AS distinct_values_sept_to_upload,
       (SELECT max(m.views) FROM vmax m WHERE m.video_id = (SELECT id FROM _vid)) AS views,
       (SELECT max(m.views) FROM vmax m WHERE m.video_id = (SELECT id FROM _vid))
         / (SELECT subs FROM _d WHERE day = (SELECT d FROM up) - 1) AS views_per_sub,
       1 AS n,
       (SELECT min(day) FROM _d) AS window_from, (SELECT max(day) FROM _d) AS window_to;
-- @rows comparison
WITH subs AS (SELECT key, arg_max(subs, day) AS subs_before FROM subs_day
              WHERE day < (SELECT pub_local::DATE - 1 FROM _vid) GROUP BY 1)
SELECT v.key AS ch, v.id AS video_id, v.short, m.views, s.subs_before, m.views / s.subs_before AS views_per_sub
FROM v JOIN vmax m ON m.video_id = v.id JOIN subs s USING (key)
WHERE v.published_at >= (SELECT published_at FROM _vid) - INTERVAL 2 DAY
ORDER BY views_per_sub DESC, video_id LIMIT 6;
