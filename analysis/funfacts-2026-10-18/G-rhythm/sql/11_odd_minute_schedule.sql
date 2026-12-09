-- Most common exact Berlin clock time (HH:MM) per channel and its share.
SET TimeZone = 'UTC';
WITH v AS (SELECT channel_id, is_short, published_at, strftime(timezone('Europe/Berlin', published_at::TIMESTAMPTZ), '%H:%M') AS hm FROM videos),
tot AS (SELECT channel_id, count(*) AS channel_n FROM videos GROUP BY 1)
SELECT c.title, hm, count(*) AS n_at_time, sum(is_short::INT) AS shorts_at_time, any_value(t.channel_n) AS channel_n,
       round(count(*) / any_value(t.channel_n), 3) AS share, min(published_at) AS first_at, max(published_at) AS last_at
FROM v JOIN channels c ON c.id = v.channel_id JOIN tot t ON t.channel_id = v.channel_id
GROUP BY c.title, v.channel_id, hm
QUALIFY row_number() OVER (PARTITION BY v.channel_id ORDER BY count(*) DESC) = 1
ORDER BY n_at_time DESC LIMIT 10;
-- pixeledi Tech Hub 07:22 share of its 2026 Shorts
SELECT count(*) AS shorts_2026, sum((strftime(timezone('Europe/Berlin', published_at::TIMESTAMPTZ), '%H:%M') = '07:22')::INT) AS at_0722
FROM videos WHERE channel_id = 'UCJyUUL1IvGZCMTKK_nAIINA' AND is_short AND year(published_at) = 2026;
