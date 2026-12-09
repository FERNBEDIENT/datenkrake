-- Oldest video, first is_short video, first is_short from 2021 on, most uploads,
-- most was_livestream flags, Sunday shares.
SELECT 'oldest' AS what, v.id, c.title AS channel, v.published_at, v.title FROM videos v JOIN channels c ON c.id=v.channel_id ORDER BY v.published_at LIMIT 1;
SELECT 'first_is_short' AS what, v.id, c.title AS channel, v.published_at, v.title, v.duration_s FROM videos v JOIN channels c ON c.id=v.channel_id WHERE v.is_short ORDER BY v.published_at LIMIT 1;
SELECT 'first_is_short_2021' AS what, v.id, c.title AS channel, v.published_at, v.title FROM videos v JOIN channels c ON c.id=v.channel_id WHERE v.is_short AND v.published_at >= TIMESTAMP '2021-01-01' ORDER BY v.published_at LIMIT 1;
SELECT 'is_short_before_2021' AS what, count(*) AS n FROM videos WHERE is_short AND published_at < TIMESTAMP '2021-01-01';
SELECT c.title, v.channel_id, count(*) AS uploads FROM videos v JOIN channels c ON c.id=v.channel_id GROUP BY 1, 2 ORDER BY uploads DESC LIMIT 1;
SELECT c.title, v.channel_id, count(*) AS uploads, sum(was_livestream::INT) AS livestream_flag FROM videos v JOIN channels c ON c.id=v.channel_id GROUP BY 1, 2 ORDER BY livestream_flag DESC LIMIT 3;
SET TimeZone = 'UTC';
SELECT c.title, v.channel_id, count(*) AS n, round(avg((isodow(timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ)) = 7)::INT), 3) AS sunday_share
FROM videos v JOIN channels c ON c.id=v.channel_id GROUP BY 1, 2 HAVING count(*) >= 100 ORDER BY sunday_share DESC;
