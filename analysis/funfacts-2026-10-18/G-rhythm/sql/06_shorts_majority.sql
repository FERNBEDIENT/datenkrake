-- Niche-wide Shorts share per UTC month since 2022; first month above 50 %.
SELECT date_trunc('month', published_at)::DATE AS month, count(*) AS n, sum(is_short::INT) AS shorts,
       round(avg(is_short::INT), 3) AS shorts_share
FROM videos WHERE published_at >= TIMESTAMP '2022-01-01' GROUP BY 1 ORDER BY 1;
-- Shorts share per channel since 2025 (channels with >= 50 uploads in that window)
SELECT c.title, count(*) AS n, round(avg(v.is_short::INT), 3) AS shorts_share
FROM videos v JOIN channels c ON c.id = v.channel_id
WHERE v.published_at >= TIMESTAMP '2025-01-01' GROUP BY 1 HAVING count(*) >= 50 ORDER BY 3 DESC;
-- Jan Pörtner Shorts share by year
SELECT year(published_at) AS y, count(*) AS n, round(avg(is_short::INT), 2) AS shorts_share
FROM videos WHERE channel_id = 'UCmFmdM1ZMo0xJW-A4vMrcfw' GROUP BY 1 ORDER BY 1;
