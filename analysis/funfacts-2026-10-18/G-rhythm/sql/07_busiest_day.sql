-- Busiest single Berlin day across the niche, and the busiest channel-days.
SET TimeZone = 'UTC';
WITH v AS (SELECT v.*, timezone('Europe/Berlin', published_at::TIMESTAMPTZ)::DATE AS d FROM videos v)
SELECT d, count(*) AS uploads, count(DISTINCT channel_id) AS channels, sum((NOT is_short)::INT) AS long_form
FROM v GROUP BY 1 ORDER BY uploads DESC LIMIT 5;
WITH v AS (SELECT v.*, timezone('Europe/Berlin', published_at::TIMESTAMPTZ)::DATE AS d FROM videos v)
SELECT c.title, v.channel_id, d, count(*) AS uploads, sum(is_short::INT) AS shorts,
       min(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) AS first_b, max(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) AS last_b
FROM v JOIN channels c ON c.id = v.channel_id GROUP BY 1, 2, 3 ORDER BY uploads DESC LIMIT 5;
-- Day with the most distinct channels
WITH v AS (SELECT v.*, timezone('Europe/Berlin', published_at::TIMESTAMPTZ)::DATE AS d FROM videos v)
SELECT d, count(DISTINCT channel_id) AS channels, count(*) AS uploads FROM v GROUP BY 1 ORDER BY channels DESC LIMIT 3;
-- Busiest ISO week (Berlin)
WITH v AS (SELECT v.*, date_trunc('week', timezone('Europe/Berlin', published_at::TIMESTAMPTZ))::DATE AS wk FROM videos v)
SELECT wk, count(*) AS uploads, count(DISTINCT channel_id) AS channels, sum((NOT is_short)::INT) AS long_form
FROM v GROUP BY 1 ORDER BY uploads DESC LIMIT 3;
