-- was: how stale the view total is (last poll per tier) and how much of the 332 Mio. comes from videos last polled before August
SELECT poll_tier, count(*) AS videos, max(last_polled_at) AS last_poll,
       count(*) FILTER (WHERE last_polled_at < TIMESTAMP '2026-08-01') AS polled_before_aug
FROM vv GROUP BY 1 ORDER BY 2 DESC;

SELECT sum(l.views_max) AS views_total,
       sum(l.views_max) FILTER (WHERE vv.last_polled_at < TIMESTAMP '2026-08-01') AS views_polled_before_aug,
       round(100.0 * sum(l.views_max) FILTER (WHERE vv.last_polled_at < TIMESTAMP '2026-08-01') / sum(l.views_max), 1) AS pct_before_aug
FROM vv JOIN vlast l ON l.video_id = vv.id;

-- sum of the displayed subscriber counts (the "1,8 Mio. Abos" line)
SELECT sum(c.subs) AS subs_sum FROM vch JOIN chlast c USING (channel_id);
