-- Uploads per year across the 47 channels, all and long-form only; 2026 is partial (to 2026-10-18).
SELECT year(published_at) AS y, count(*) AS uploads, sum((NOT is_short)::INT) AS long_form,
       count(DISTINCT channel_id) AS active_channels
FROM videos GROUP BY 1 ORDER BY 1;
-- Same window comparison: 1 Jan to 18 Oct of each year
SELECT year(published_at) AS y, count(*) AS uploads, sum((NOT is_short)::INT) AS long_form, sum(is_short::INT) AS shorts
FROM videos WHERE strftime(published_at, '%m-%d') <= '10-18' AND year(published_at) IN (2024, 2025, 2026) GROUP BY 1 ORDER BY 1;
-- Peak months
SELECT date_trunc('month', published_at)::DATE AS month, count(*) AS uploads, sum((NOT is_short)::INT) AS long_form
FROM videos GROUP BY 1 ORDER BY 2 DESC LIMIT 3;
