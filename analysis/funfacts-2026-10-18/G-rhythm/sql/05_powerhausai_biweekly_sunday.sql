-- PowerHausAI: weekday, Berlin hour and day gaps between consecutive uploads (Berlin dates).
SET TimeZone = 'UTC';
WITH v AS (
  SELECT timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS b FROM videos
  WHERE channel_id = 'UC78B-KYk8lu9wCpJrMfY6aA'),
g AS (SELECT b, isodow(b) AS dow, date_diff('day', lag(b::DATE) OVER (ORDER BY b), b::DATE) AS gap_days FROM v)
SELECT 'weekday' AS what, dow::VARCHAR AS value, count(*) AS n FROM g GROUP BY 2
UNION ALL
SELECT 'gap_days', gap_days::VARCHAR, count(*) FROM g WHERE gap_days IS NOT NULL GROUP BY 2
UNION ALL
SELECT 'hour_berlin', hour(b)::VARCHAR, count(*) FROM g GROUP BY 2
ORDER BY 1, 3 DESC;
