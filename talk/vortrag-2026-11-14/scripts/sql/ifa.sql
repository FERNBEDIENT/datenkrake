-- method: Uploads (lange Videos und Shorts) je Kalendertag in Berliner Zeit; Jan Pörtner im September 2026 und der Tag mit den meisten Uploads eines Kanals überhaupt (39 Kanäle).
-- @series
WITH d AS (SELECT range::DATE AS day FROM range(DATE '2026-09-01', DATE '2026-10-01', INTERVAL 1 DAY))
SELECT d.day, count(v.id) AS uploads, count(v.id) FILTER (WHERE v.short) AS shorts
FROM d LEFT JOIN v ON v.key = 'jan_poertner' AND v.pub_local::DATE = d.day
GROUP BY 1 ORDER BY 1;
-- @values
WITH cd AS (SELECT key, pub_local::DATE AS day, count(*) AS uploads, count(*) FILTER (WHERE short) AS shorts FROM v GROUP BY 1, 2),
top AS (SELECT * FROM cd ORDER BY uploads DESC, day, key LIMIT 1),
jp AS (SELECT * FROM cd WHERE key = 'jan_poertner' ORDER BY uploads DESC, day LIMIT 1),
second AS (SELECT * FROM cd WHERE NOT (key = (SELECT key FROM top) AND day = (SELECT day FROM top)) ORDER BY uploads DESC, day, key LIMIT 1)
SELECT jp.day AS jan_poertner_day, jp.uploads AS jan_poertner_uploads, jp.shorts AS jan_poertner_shorts,
       top.key AS record_ch, top.day AS record_day, top.uploads AS record_uploads,
       second.key AS second_ch, second.day AS second_day, second.uploads AS second_uploads,
       (SELECT median(uploads) FROM cd WHERE key = 'jan_poertner' AND year(day) = 2026) AS jan_poertner_median_upload_day_2026,
       (SELECT count(*) FROM v) AS n,
       DATE '2026-09-01' AS window_from, DATE '2026-09-30' AS window_to
FROM jp, top, second;
