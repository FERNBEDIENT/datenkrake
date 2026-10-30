-- method: Unser eigener Kanal FERNBEDIENT: Videoliste, Aufrufe = höchste gemessene Zahl je Video, summiert; A/B-Tests des ersten langen Videos = gesehene Titel (video_titles) und Thumbnails (thumbnails); Abos wie bei allen Kanälen (Tagesmaximum). Die Tage seit dem letzten Upload rechnet die Folie aus dem Datum. Willkommens-Kommentare von Creator-Accounts der 39 Kanäle kommen aus der privaten Kommentartabelle (Prod-Aggregat).
CREATE TEMP TABLE _f AS
SELECT v.id, v.title, v.short, v.pub_local, coalesce(m.views, 0) AS views
FROM v LEFT JOIN vmax m ON m.video_id = v.id WHERE v.key = 'fernbedient';
-- @rows
SELECT id AS video_id, title, short, pub_local::DATE AS published, views,
       (SELECT count(*) FROM video_titles t WHERE t.video_id = _f.id) AS titles,
       (SELECT count(*) FROM thumbnails t WHERE t.video_id = _f.id) AS thumbnails
FROM _f ORDER BY pub_local, id;
-- @list upload_days
SELECT DISTINCT pub_local::DATE FROM _f ORDER BY 1;
-- @values
WITH first_long AS (SELECT * FROM _f WHERE NOT short ORDER BY pub_local, id LIMIT 1)
SELECT count(*) FILTER (WHERE NOT short) AS videos, count(*) FILTER (WHERE short) AS shorts,
       sum(views) AS views, sum(views) FILTER (WHERE short) / sum(views) AS shorts_view_share,
       (SELECT views FROM first_long) AS first_video_views,
       (SELECT count(*) FROM video_titles t WHERE t.video_id = (SELECT id FROM first_long)) AS first_video_titles,
       (SELECT count(*) FROM thumbnails t WHERE t.video_id = (SELECT id FROM first_long)) AS first_video_thumbnails,
       min(pub_local)::DATE AS first_upload, max(pub_local)::DATE AS last_upload,
       count(DISTINCT pub_local::DATE) AS upload_days,
       (SELECT arg_max(subs, day) FROM subs_day WHERE key = 'fernbedient') AS subs,
       count(*) AS n
FROM _f;
