-- Median Berlin upload time (decimal hours) per year, channel-years with >= 15 uploads,
-- for the channels with the largest drift (found by scanning all channels in Python).
SET TimeZone = 'UTC';
WITH v AS (
  SELECT channel_id, year(b) AS y, hour(b) + minute(b) / 60.0 AS hf, is_short
  FROM (SELECT channel_id, is_short, timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS b FROM videos))
SELECT c.title, y, count(*) AS n, round(median(hf), 2) AS median_hour,
       round(median(hf) FILTER (WHERE NOT is_short), 2) AS median_hour_long_form
FROM v JOIN channels c ON c.id = v.channel_id
WHERE c.title IN ('Steuer dein Leben', 'SmartHomeFox', 'smarterkram | Olli', 'Spiel und Zeug')
GROUP BY 1, 2 HAVING count(*) >= 15 ORDER BY 1, 2;
