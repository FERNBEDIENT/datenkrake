-- method: Alle Titel und Thumbnails, die die Datenkrake je Video gesehen hat (video_titles, thumbnails, A/B-Varianten eingeschlossen), seit Beginn der Erfassung, 39 Kanäle. observation_n = wie oft eine Variante beim Abfragen auftauchte. Welcher Titel bleibt, entscheidet das Publikum über Klicks und Wiedergabezeit; YouTube verteilt nur, wie oft jede Version gezeigt wird. Der aktuelle Titel steht in videos.title.
CREATE TEMP TABLE _nt AS SELECT vt.video_id, count(*) AS titles FROM video_titles vt JOIN v ON v.id = vt.video_id GROUP BY 1;
CREATE TEMP TABLE _nth AS SELECT th.video_id, count(*) AS thumbs FROM thumbnails th JOIN v ON v.id = th.video_id GROUP BY 1;
CREATE TEMP TABLE _top AS SELECT video_id FROM _nt ORDER BY titles DESC, video_id LIMIT 1;
-- @rows
SELECT vt.title, berlin(vt.first_seen_at)::DATE AS first_seen, berlin(vt.last_seen_at)::DATE AS last_seen,
       vt.observation_n, vt.title = v.title AS is_current
FROM video_titles vt JOIN v ON v.id = vt.video_id
WHERE vt.video_id = (SELECT video_id FROM _top)
ORDER BY vt.first_seen_at, vt.title;
-- @values video
SELECT v.key AS ch, v.id AS video_id, v.title AS current_title, v.pub_local::DATE AS published, _nt.titles
FROM v JOIN _nt ON _nt.video_id = v.id WHERE v.id = (SELECT video_id FROM _top);
-- @rows by_channel
SELECT v.key AS ch, count(*) AS videos,
       count(*) FILTER (WHERE coalesce(nt.titles, 0) > 1) AS videos_multi_title,
       count(*) FILTER (WHERE coalesce(nt.titles, 0) > 1) / count(*) AS multi_title_share,
       count(*) FILTER (WHERE coalesce(th.thumbs, 0) > 1) AS videos_multi_thumb,
       count(*) FILTER (WHERE coalesce(th.thumbs, 0) > 1) / count(*) AS multi_thumb_share
FROM v LEFT JOIN _nt nt ON nt.video_id = v.id LEFT JOIN _nth th ON th.video_id = v.id
GROUP BY 1 ORDER BY multi_title_share DESC, ch;
-- @values
SELECT (SELECT sum(titles) FROM _nt) AS titles_total,
       (SELECT count(*) FROM _nt) AS videos_with_titles,
       (SELECT count(*) FROM _nt WHERE titles > 1) AS videos_multi_title,
       (SELECT count(*) FROM _nth WHERE thumbs > 1) AS videos_multi_thumb,
       (SELECT sum(thumbs) FROM _nth) AS thumbnails_total,
       (SELECT count(*) FROM v) AS n,
       (SELECT berlin(min(first_seen_at))::DATE FROM video_titles) AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to;
