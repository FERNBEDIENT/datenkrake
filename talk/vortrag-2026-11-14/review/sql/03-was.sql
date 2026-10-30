-- was: the six totals of the 39 visible channels (channels, subs, videos, shorts, views, comments, hours)
SELECT count(*) AS channels FROM vch;

-- subscribers: latest displayed value per channel, summed
SELECT sum(subs) AS subs_latest, min(observed_at) AS oldest_latest_poll FROM chlast JOIN vch USING (channel_id);

-- videos and shorts
SELECT count(*) AS videos, sum(is_short::int) AS shorts, sum((NOT is_short)::int) AS long_form,
       sum(was_livestream::int) AS live_or_premiere FROM vv;

-- views: max measured per video vs last non-zero poll; share of views from videos last polled before August
SELECT sum(l.views_max) AS views_sum_max, sum(l.views) AS views_sum_last,
       sum(l.views_max) FILTER (WHERE l.observed_at < TIMESTAMP '2026-08-01') AS views_last_polled_before_aug,
       round(100.0 * sum(l.views_max) FILTER (WHERE l.observed_at < TIMESTAMP '2026-08-01') / sum(l.views_max), 1) AS pct_views_stale,
       count(*) FILTER (WHERE l.observed_at < TIMESTAMP '2026-08-01') AS videos_stale,
       count(*) FILTER (WHERE l.video_id IS NULL OR l.views IS NULL) AS videos_without_views
FROM vv LEFT JOIN vlast l ON l.video_id = vv.id;

-- comments: fetched per video vs the channel aggregate (totalComments)
SELECT sum(cc.total_fetched) AS comments_fetched FROM vv JOIN comment_counts cc ON cc.video_id = vv.id;
SELECT sum((a.data->>'totalComments')::bigint) AS total_comments_agg,
       sum((a.data->>'creatorReplies')::bigint) AS creator_replies,
       sum((a.data->>'fetchedReplies')::bigint) AS fetched_replies,
       sum((a.data->>'uniqueCommenters')::bigint) AS unique_commenters_summed
FROM analysis_comments_channel a JOIN vch c ON c.channel_id = a.channel_id;

-- hours of video (duration_s mostly missing for Shorts)
SELECT round(sum(duration_s) / 3600.0, 1) AS hours, count(*) FILTER (WHERE duration_s IS NULL) AS without_duration,
       count(*) FILTER (WHERE duration_s IS NULL AND is_short) AS shorts_without_duration FROM vv;

-- how stale: last poll per tier (39 channels) and growth of older videos that are still polled (July -> late October)
SELECT vv.poll_tier, count(*) AS videos, max(l.observed_at) AS newest_last_poll, sum(l.views_max) AS views
FROM vv JOIN vlast l ON l.video_id = vv.id GROUP BY 1 ORDER BY views DESC;
WITH jul AS (
  SELECT s.video_id, max(s.views) AS v_jul FROM video_stats s
  WHERE s.observed_at BETWEEN TIMESTAMP '2026-07-10' AND TIMESTAMP '2026-07-17' GROUP BY 1),
oct AS (
  SELECT s.video_id, max(s.views) AS v_oct FROM video_stats s
  WHERE s.observed_at >= TIMESTAMP '2026-10-23' GROUP BY 1)
SELECT count(*) AS old_videos_polled_both, round(sum(v_oct) / sum(v_jul)::double, 3) AS growth_factor_jul_to_oct
FROM vv JOIN jul ON jul.video_id = vv.id JOIN oct ON oct.video_id = vv.id
WHERE vv.published_at < TIMESTAMP '2025-10-01' AND v_jul > 0;
