-- Uploads on 24 December and 1 January (Berlin dates), by channel, with the years.
SET TimeZone = 'UTC';
WITH v AS (SELECT channel_id, timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS b FROM videos)
SELECT CASE WHEN month(b) = 12 THEN '12-24' ELSE '01-01' END AS day, c.title, count(*) AS n,
       count(DISTINCT year(b)) AS years, list(DISTINCT year(b) ORDER BY year(b)) AS year_list
FROM v JOIN channels c ON c.id = v.channel_id
WHERE (month(b) = 12 AND day(b) = 24) OR (month(b) = 1 AND day(b) = 1)
GROUP BY 1, 2 ORDER BY 1 DESC, years DESC, n DESC LIMIT 12;
WITH v AS (SELECT timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS b FROM videos)
SELECT sum((month(b)=12 AND day(b)=24)::INT) AS dec24, sum((month(b)=1 AND day(b)=1)::INT) AS jan1 FROM v;
-- SmartHome yourself Christmas Eve videos
SELECT id, timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS berlin, title FROM videos
WHERE channel_id = 'UCd-TcFifNC20TrnEiESNumw' AND month(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) = 12
  AND day(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) = 24 ORDER BY published_at;
