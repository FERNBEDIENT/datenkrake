-- Uploads published 03:00-03:59 Berlin time, and 00:00-04:59, by channel.
SET TimeZone = 'UTC';
WITH v AS (SELECT channel_id, hour(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) AS h FROM videos)
SELECT c.title, sum((h = 3)::INT) AS at_3am, sum((h < 5)::INT) AS h0_to_5, count(*) AS n
FROM v JOIN channels c ON c.id = v.channel_id GROUP BY 1 ORDER BY at_3am DESC LIMIT 5;
WITH v AS (SELECT hour(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) AS h FROM videos)
SELECT sum((h = 3)::INT) AS all_3am, sum((h < 5)::INT) AS all_0_to_5, count(*) AS n FROM v;
-- Tipps, Tests & News 3 am uploads by year
SELECT year(published_at) AS y, count(*) AS n FROM videos
WHERE channel_id = 'UC-5KmnMSdcO0w1ignxi4Ofw' AND hour(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) = 3 GROUP BY 1 ORDER BY 1;
