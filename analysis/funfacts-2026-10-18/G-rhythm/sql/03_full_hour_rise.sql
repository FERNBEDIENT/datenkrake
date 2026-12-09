-- Share of long-form uploads published in minute :00 (scheduled uploads land at hh:00:xx), per year.
-- Minute is the same in UTC and Berlin (whole-hour offset), so no time-zone conversion needed.
SELECT year(published_at) AS y, count(*) AS n, count(DISTINCT channel_id) AS channels,
       round(avg((minute(published_at) = 0)::INT), 3) AS share_full_hour,
       round(avg((minute(published_at) IN (0, 15, 30, 45))::INT), 3) AS share_quarter_hour
FROM videos WHERE NOT is_short GROUP BY 1 ORDER BY 1;
-- Channel fixed-effect check: mean over channels (>= 20 long-form uploads in the year) of the per-channel share
WITH cy AS (
  SELECT channel_id, year(published_at) AS y, count(*) AS n, avg((minute(published_at) = 0)::INT) AS s
  FROM videos WHERE NOT is_short GROUP BY 1, 2 HAVING count(*) >= 20)
SELECT y, count(*) AS channels, round(avg(s), 3) AS mean_channel_share FROM cy GROUP BY 1 ORDER BY 1;
