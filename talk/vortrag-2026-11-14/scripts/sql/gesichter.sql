-- method: Gesichtserkennung auf dem aktuellen Thumbnail (thumbnail_features.data.faces > 0), lange Videos der 39 Kanäle, Kanäle ab 30 Thumbnails; Szene gesamt über alle Thumbnails einschließlich Shorts.
-- @rows
SELECT v.key AS ch, count(*) AS thumbnails, avg(((t.data->>'faces')::INTEGER > 0)::INT) AS face_share
FROM thumbnail_features t JOIN v ON v.id = t.video_id
WHERE NOT v.short GROUP BY 1 HAVING count(*) >= 30 ORDER BY face_share DESC, ch;
-- @values
SELECT avg(((t.data->>'faces')::INTEGER > 0)::INT) AS face_share_all,
       avg(((t.data->>'faces')::INTEGER > 0)::INT) FILTER (WHERE NOT v.short) AS face_share_long,
       count(*) AS n
FROM thumbnail_features t JOIN v ON v.id = t.video_id;
-- @values
SELECT 30 AS min_thumbnails;
