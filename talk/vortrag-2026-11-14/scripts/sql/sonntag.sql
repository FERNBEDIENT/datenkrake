-- method: Lange Videos (ohne Shorts) der 39 Kanäle nach Wochentag der Veröffentlichung in Berliner Zeit, alle Jahre. Je Kanal der häufigste Wochentag seit 01.01.2025 (ab 15 langen Videos, bei Gleichstand der frühere Wochentag). Vollster Termin = Wochentag und volle Stunde seit 01.01.2025 mit den meisten langen Videos.
-- @series
SELECT isodow(pub_local) AS dow,
       ['Mo','Di','Mi','Do','Fr','Sa','So'][isodow(pub_local)] AS label,
       count(*) AS videos
FROM v WHERE NOT short GROUP BY 1, 2 ORDER BY 1;
-- @rows
WITH x AS (SELECT key, isodow(pub_local) AS dow, count(*) AS n FROM v WHERE NOT short AND pub_local >= TIMESTAMP '2025-01-01' GROUP BY 1, 2),
t AS (SELECT key, sum(n) AS total FROM x GROUP BY 1 HAVING sum(n) >= 15)
SELECT t.key AS ch, t.total AS videos,
       -- tie: the earlier weekday (Monday first)
       first(x.dow ORDER BY x.n DESC, x.dow) AS top_dow,
       ['Mo','Di','Mi','Do','Fr','Sa','So'][first(x.dow ORDER BY x.n DESC, x.dow)] AS top_label,
       max(x.n) / t.total AS top_share
FROM t JOIN x USING (key) GROUP BY t.key, t.total ORDER BY top_share DESC, ch;
-- @values
WITH d AS (SELECT isodow(pub_local) AS dow, count(*) AS n FROM v WHERE NOT short GROUP BY 1),
slot AS (SELECT isodow(pub_local) AS dow, hour(pub_local) AS h, count(*) AS n, count(DISTINCT key) AS channels
         FROM v WHERE NOT short AND pub_local >= TIMESTAMP '2025-01-01' GROUP BY 1, 2 ORDER BY n DESC, dow, h LIMIT 1)
SELECT (SELECT n FROM d WHERE dow = 7) AS sunday,
       (SELECT n FROM d WHERE dow = 1) AS monday,
       (SELECT n FROM d WHERE dow = 7) / (SELECT n FROM d WHERE dow = 1) AS sunday_per_monday,
       (SELECT ['Mo','Di','Mi','Do','Fr','Sa','So'][dow] FROM slot) AS top_slot_day,
       (SELECT h FROM slot) AS top_slot_hour,
       (SELECT n FROM slot) AS top_slot_videos,
       (SELECT channels FROM slot) AS top_slot_channels,
       (SELECT sum(n) FROM d) AS n,
       (SELECT min(pub_local)::DATE FROM v) AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to;
-- @values
-- thresholds of the per-channel rows
SELECT DATE '2025-01-01' AS since, 15 AS min_videos;
