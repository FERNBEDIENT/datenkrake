-- R01 check, written independently of 01: versions generated as a list, titles matched
-- with LIKE plus a digit guard, winner per version with QUALIFY, long-form only.
WITH ver AS (
  SELECT y::varchar || '.' || m::varchar AS version
  FROM range(2022, 2027) t(y), range(1, 13) u(m)),
hit AS (
  SELECT ver.version, r.name, v.published_at
  FROM ver
  JOIN videos v ON v.title LIKE '%' || ver.version || '%'
       AND NOT regexp_matches(v.title, ver.version || '[0-9]')
       AND NOT regexp_matches(v.title, '[0-9.]' || replace(ver.version, '.', '\.'))
       AND (v.title ILIKE '%home assistant%' OR v.title ILIKE '%homeassistant%' OR v.title LIKE '%HA %')
       AND NOT v.is_short
  JOIN room r ON r.channel_id = v.channel_id),
per_ch AS (SELECT version, name, min(published_at) t FROM hit GROUP BY 1, 2),
winners AS (
  SELECT version, name, t, count(*) OVER (PARTITION BY version) AS nch
  FROM per_ch
  QUALIFY row_number() OVER (PARTITION BY version ORDER BY t) = 1)
SELECT name, count(*) AS wins, count(*) FILTER (WHERE t >= '2024-01-01') AS wins_since_2024
FROM winners WHERE nch >= 2 GROUP BY 1 ORDER BY wins DESC;

-- Smartzeug's weekday and hour (Berlin) for its release videos: the Thursday before
SELECT dayname(timezone('Europe/Berlin', v.published_at::timestamptz)) AS weekday, count(*) AS videos
FROM videos v
WHERE v.channel_id = 'UC9GhECy9pXpEnzedm_w07wA' AND NOT v.is_short
  AND regexp_matches(v.title, '20(2[2-6])\.(1[0-2]|[1-9])') AND v.title ILIKE '%home assistant%'
GROUP BY 1 ORDER BY 2 DESC;

-- simon42's weekday for its release videos
SELECT dayname(timezone('Europe/Berlin', v.published_at::timestamptz)) AS weekday, count(*) AS videos
FROM videos v
WHERE v.channel_id = 'UCiU--5PKQOMdfMTG7dTKc7g' AND NOT v.is_short
  AND regexp_matches(v.title, '20(2[2-6])\.(1[0-2]|[1-9])') AND (v.title ILIKE '%home assistant%' OR v.title LIKE '%HA %')
GROUP BY 1 ORDER BY 2 DESC;
