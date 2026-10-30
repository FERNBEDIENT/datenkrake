-- R09 Each creator's most-viewed video: for three people in the room it is a Short, and
-- haus:automation's is a window-cleaning robot, not a tutorial.
-- video_stats_latest = last poll per video. Long-form archive videos sit in the cold tier
-- and were last polled around 2026-06-21, so their counts are lower bounds; the second
-- query checks whether any of them could have caught up since.

-- 1) most-viewed video per room channel, with the date of its last poll
SELECT r.name, arg_max(v.id, l.views) AS video_id, arg_max(v.title, l.views) AS title,
       arg_max(v.is_short, l.views) AS is_short, max(l.views) AS views,
       arg_max(l.observed_at::date, l.views) AS last_polled, arg_max(v.published_at::date, l.views) AS published
FROM room r JOIN videos v ON v.channel_id = r.channel_id JOIN video_stats_latest l ON l.video_id = v.id
GROUP BY 1 ORDER BY views DESC;

-- 2) haus:automation: the top Short against the best long-form videos, with the long-form
--    growth rate in June extrapolated to the export day
WITH lf AS (
  SELECT v.id, v.title, l.views, l.observed_at
  FROM videos v JOIN video_stats_latest l ON l.video_id = v.id
  WHERE v.channel_id = 'UCRDCsZvUg75Bibp9qYbHivw' AND NOT v.is_short
  ORDER BY l.views DESC LIMIT 3),
rate AS (
  SELECT s.video_id, (max(s.views) - min(s.views)) / (epoch(max(s.observed_at) - min(s.observed_at)) / 86400) AS views_per_day
  FROM video_stats s WHERE s.video_id IN (SELECT id FROM lf) AND s.observed_at >= '2026-06-01' GROUP BY 1)
SELECT lf.title, lf.views, lf.observed_at::date AS last_polled, round(rate.views_per_day) AS views_per_day_june,
       round(lf.views + rate.views_per_day * epoch(TIMESTAMP '2026-10-30' - lf.observed_at) / 86400) AS projected_1030
FROM lf JOIN rate ON rate.video_id = lf.id ORDER BY lf.views DESC;

SELECT v.title, l.views, l.observed_at, v.published_at FROM videos v JOIN video_stats_latest l ON l.video_id = v.id
WHERE v.id = 'O17d2bDVtyI';
