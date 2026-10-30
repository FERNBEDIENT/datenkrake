-- method: Unser eigener Kanal FERNBEDIENT: Videoliste, Aufrufe = höchste gemessene Zahl je Video mit dem Tag dieser Messung (views_measured; die langen Videos werden seltener abgefragt, die Summe ist eine Untergrenze), summiert; A/B-Tests des ersten langen Videos = gesehene Titel (video_titles) und Thumbnails (thumbnails); Abos wie bei allen Kanälen (Tagesmaximum). „Weg“ (gone) = ein Video, das die Datenkrake seit mehr als 30 Tagen vor dem Snapshot nirgends mehr gesehen hat (keine Messung, kein Titel, kein Thumbnail), vermutlich gelöscht oder privat. Die Tage seit dem letzten Upload rechnet die Folie aus dem Datum. Willkommens-Kommentare von Creator-Accounts der 39 Kanäle kommen aus der privaten Kommentartabelle (Prod-Aggregat).
CREATE TEMP TABLE _f AS
SELECT v.id, v.title, v.short, v.pub_local, coalesce(m.views, 0) AS views, m.last_obs,
       greatest(m.last_obs,
                (SELECT max(last_seen_at) FROM video_titles t WHERE t.video_id = v.id),
                (SELECT max(last_seen_at) FROM thumbnails t WHERE t.video_id = v.id)) AS last_seen
FROM v LEFT JOIN vmax m ON m.video_id = v.id WHERE v.key = 'fernbedient';
CREATE TEMP TABLE _g AS
SELECT *, last_seen < (SELECT ts FROM snap) - INTERVAL 30 DAY AS gone FROM _f;
-- @rows
SELECT id AS video_id, title, short, pub_local::DATE AS published, views,
       berlin(last_obs)::DATE AS views_measured, berlin(last_seen)::DATE AS last_seen, gone,
       (SELECT count(*) FROM video_titles t WHERE t.video_id = _g.id) AS titles,
       (SELECT count(*) FROM thumbnails t WHERE t.video_id = _g.id) AS thumbnails
FROM _g ORDER BY pub_local, id;
-- @list upload_days
SELECT DISTINCT pub_local::DATE FROM _g ORDER BY 1;
-- @values
WITH first_long AS (SELECT * FROM _g WHERE NOT short ORDER BY pub_local, id LIMIT 1)
SELECT count(*) FILTER (WHERE NOT short) AS videos, count(*) FILTER (WHERE short) AS shorts,
       count(*) FILTER (WHERE short AND NOT gone) AS shorts_online,
       count(*) FILTER (WHERE gone) AS gone,
       berlin(max(last_seen) FILTER (WHERE gone))::DATE AS gone_last_seen,
       sum(views) AS views, sum(views) FILTER (WHERE short) / sum(views) AS shorts_view_share,
       berlin(min(last_obs) FILTER (WHERE NOT gone))::DATE AS views_oldest_measurement,
       berlin(max(last_obs))::DATE AS views_newest_measurement,
       (SELECT views FROM first_long) AS first_video_views,
       (SELECT berlin(last_obs)::DATE FROM first_long) AS first_video_views_measured,
       (SELECT count(*) FROM video_titles t WHERE t.video_id = (SELECT id FROM first_long)) AS first_video_titles,
       (SELECT count(*) FROM thumbnails t WHERE t.video_id = (SELECT id FROM first_long)) AS first_video_thumbnails,
       min(pub_local)::DATE AS first_upload, max(pub_local)::DATE AS last_upload,
       count(DISTINCT pub_local::DATE) AS upload_days,
       (SELECT arg_max(subs, day) FROM subs_day WHERE key = 'fernbedient') AS subs,
       count(*) AS n
FROM _g;
