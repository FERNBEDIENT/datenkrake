-- Weekday (Berlin) of long-form uploads, mean over channels with >= 50 long-form videos
-- (each channel weighted equally), plus pooled shares. isodow: 1 = Monday ... 7 = Sunday.
SET TimeZone = 'UTC';
WITH v AS (
  SELECT channel_id, isodow(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) AS dow
  FROM videos WHERE NOT is_short),
big AS (SELECT channel_id FROM v GROUP BY 1 HAVING count(*) >= 50),
per AS (
  SELECT channel_id, dow, count(*)::DOUBLE / sum(count(*)) OVER (PARTITION BY channel_id) AS share
  FROM v WHERE channel_id IN (SELECT channel_id FROM big) GROUP BY 1, 2),
full_grid AS (
  SELECT b.channel_id, d.dow, coalesce(p.share, 0) AS share
  FROM big b CROSS JOIN range(1, 8) d(dow) LEFT JOIN per p ON p.channel_id = b.channel_id AND p.dow = d.dow)
SELECT dow, round(avg(share), 3) AS mean_channel_share,
       sum((share < 1.0/7)::INT) AS channels_below_one_seventh, count(*) AS channels
FROM full_grid GROUP BY dow ORDER BY dow;
SELECT isodow(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) AS dow, count(*) AS n,
       round(count(*) / sum(count(*)) OVER (), 3) AS pooled_share
FROM videos WHERE NOT is_short GROUP BY 1 ORDER BY 1;
-- Last two years only
WITH v AS (
  SELECT channel_id, isodow(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) AS dow
  FROM videos WHERE NOT is_short AND published_at >= TIMESTAMP '2024-10-18')
SELECT dow, count(*) AS n, round(count(*) / sum(count(*)) OVER (), 3) AS pooled_share FROM v GROUP BY 1 ORDER BY 1;
-- Shorts vs long-form weekday shares (Shorts are flat: Monday 14,3 %)
SELECT is_short, isodow(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) AS dow,
       round(count(*) / sum(count(*)) OVER (PARTITION BY is_short), 3) AS share
FROM videos GROUP BY 1, 2 ORDER BY 1, 2;
