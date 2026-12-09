-- Community posts published in the last ~3 months vs uploads in the same window, all 47 channels.
-- A post counts when its displayed age at capture plus the time since capture is under 91 days,
-- i.e. it showed 'vor N Minuten/Stunden/Tagen/Wochen' or 'vor 1/2 Monat(en)'. 'vor 3 Monaten' is excluded
-- because YouTube floors the unit (3 to 4 months).
WITH a AS (
  SELECT p.channel_id, p.captured_at,
         CAST(regexp_extract(p.published_text, 'vor ([0-9]+)', 1) AS INTEGER) AS n,
         regexp_extract(p.published_text, 'vor [0-9]+ ([A-Za-z]+)', 1) AS unit
  FROM channel_posts p
), b AS (
  SELECT channel_id,
         n * CASE WHEN unit LIKE 'Minute%' THEN 1/1440.0 WHEN unit LIKE 'Stunde%' THEN 1/24.0
                  WHEN unit LIKE 'Tag%' THEN 1 WHEN unit LIKE 'Woche%' THEN 7
                  WHEN unit LIKE 'Monat%' THEN 30.44 WHEN unit LIKE 'Jahr%' THEN 365.25 END
           + date_diff('second', captured_at, TIMESTAMP '2026-10-18 22:08:04') / 86400.0 AS age_days
  FROM a
), posts AS (SELECT channel_id, count(*) AS posts_3m FROM b WHERE age_days < 91 GROUP BY 1),
ups AS (SELECT channel_id, count(*) AS uploads_3m FROM videos
        WHERE published_at >= TIMESTAMP '2026-10-18 22:08:04' - INTERVAL 91 DAY GROUP BY 1)
SELECT sum(coalesce(posts_3m,0)) AS posts_3m, sum(coalesce(uploads_3m,0)) AS uploads_3m,
       round(sum(coalesce(uploads_3m,0)) / sum(coalesce(posts_3m,0)), 1) AS uploads_per_post,
       count(*) FILTER (WHERE coalesce(posts_3m,0) > 0) AS channels_posting
FROM channels c LEFT JOIN posts p ON p.channel_id = c.id LEFT JOIN ups u ON u.channel_id = c.id;
-- per channel
WITH a AS (
  SELECT p.channel_id, p.captured_at,
         CAST(regexp_extract(p.published_text, 'vor ([0-9]+)', 1) AS INTEGER) AS n,
         regexp_extract(p.published_text, 'vor [0-9]+ ([A-Za-z]+)', 1) AS unit
  FROM channel_posts p
), b AS (
  SELECT channel_id,
         n * CASE WHEN unit LIKE 'Minute%' THEN 1/1440.0 WHEN unit LIKE 'Stunde%' THEN 1/24.0
                  WHEN unit LIKE 'Tag%' THEN 1 WHEN unit LIKE 'Woche%' THEN 7
                  WHEN unit LIKE 'Monat%' THEN 30.44 WHEN unit LIKE 'Jahr%' THEN 365.25 END
           + date_diff('second', captured_at, TIMESTAMP '2026-10-18 22:08:04') / 86400.0 AS age_days
  FROM a
), posts AS (SELECT channel_id, count(*) AS posts_3m FROM b WHERE age_days < 91 GROUP BY 1),
ups AS (SELECT channel_id, count(*) AS uploads_3m FROM videos
        WHERE published_at >= TIMESTAMP '2026-10-18 22:08:04' - INTERVAL 91 DAY GROUP BY 1)
SELECT c.title, coalesce(posts_3m,0) AS posts_3m, coalesce(uploads_3m,0) AS uploads_3m
FROM channels c LEFT JOIN posts p ON p.channel_id = c.id LEFT JOIN ups u ON u.channel_id = c.id
ORDER BY posts_3m DESC, uploads_3m DESC;
-- long-form uploads only, same window
SELECT count(*) AS long_uploads_3m FROM videos
WHERE published_at >= TIMESTAMP '2026-10-18 22:08:04' - INTERVAL 91 DAY AND is_short IS NOT TRUE;
