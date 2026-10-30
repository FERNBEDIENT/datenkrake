-- ifa: does "der zweitgrößte Upload-Tag eines Kanals überhaupt" also hold if the 8 hidden channels were counted? (numbers only, no names)
WITH cd AS (
  SELECT v.channel_id, k.visible, (v.published_at::timestamptz AT TIME ZONE 'Europe/Berlin')::date AS day, count(*) AS uploads
  FROM videos v JOIN k_ch k USING (channel_id) GROUP BY 1, 2, 3)
SELECT visible, uploads, day FROM cd ORDER BY uploads DESC LIMIT 5;
-- Jan Pörtner September total (n for the context line)
SELECT count(*) AS uploads_sept, sum(is_short::int) AS shorts_sept FROM vv
WHERE key = 'jan_poertner' AND pub_berlin >= '2026-09-01' AND pub_berlin < '2026-10-01';
