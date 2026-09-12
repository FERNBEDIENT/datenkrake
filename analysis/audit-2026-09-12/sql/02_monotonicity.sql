-- Documentation of the counter-decrement screen in forensics/B-monotonicity/, as SQL.
-- Computed in pandas against the snapshot; this is the readable equivalent.
--
-- Reading this output requires two caveats the SQL cannot express:
--  1. YouTube's public view counter is truncated and lagged, so small decrements are
--     expected artefacts of display rounding, not lost views.
--  2. A decrement whose interval straddles a flagged coverage gap (see 02_coverage_gaps.sql,
--     especially the 207-hour blackout 2026-08-07 00:00 -> 2026-08-15 14:00 UTC) carries
--     almost no evidentiary weight, because we simply were not watching in between.
WITH s AS (
  SELECT video_id, observed_at, views, likes,
         lag(views)       OVER w AS prev_views,
         lag(likes)       OVER w AS prev_likes,
         lag(observed_at) OVER w AS prev_at
  FROM video_stats
  WINDOW w AS (PARTITION BY video_id ORDER BY observed_at)
)
SELECT s.video_id,
       c.handle,
       s.prev_at,
       s.observed_at,
       extract(epoch FROM (s.observed_at - s.prev_at)) / 3600.0     AS gap_hours,
       s.prev_views,
       s.views,
       s.views - s.prev_views                                        AS delta_views,
       (s.views - s.prev_views)::numeric / nullif(s.prev_views, 0)   AS rel_delta,
       -- Does this interval overlap the 207-hour blackout?
       (s.prev_at    < timestamptz '2026-08-15 14:00+00'
        AND s.observed_at > timestamptz '2026-08-07 00:00+00')       AS straddles_blackout
FROM s
JOIN videos   v ON v.id = s.video_id
JOIN channels c ON c.id = v.channel_id
WHERE s.prev_views IS NOT NULL
  AND s.views < s.prev_views
ORDER BY (s.views - s.prev_views) ASC
LIMIT 500;

-- Subscriber reversals. channel_stats.subscribers is YouTube's rounded public figure
-- (~3 significant figures), so a reversal of one rounding step is expected and is not
-- evidence of anything. The rounding step is magnitude-dependent, which is why it is
-- computed per row rather than assumed.
WITH s AS (
  SELECT channel_id, observed_at, subscribers,
         lag(subscribers) OVER w AS prev_subs,
         lag(observed_at) OVER w AS prev_at
  FROM channel_stats
  WINDOW w AS (PARTITION BY channel_id ORDER BY observed_at)
)
SELECT c.handle,
       s.prev_at,
       s.observed_at,
       s.prev_subs,
       s.subscribers,
       s.subscribers - s.prev_subs AS delta,
       -- The implied rounding step at this magnitude: 3 significant figures.
       power(10, floor(log(10, s.subscribers::numeric)) - 2) AS rounding_step,
       abs(s.subscribers - s.prev_subs) >
         power(10, floor(log(10, s.subscribers::numeric)) - 2) AS bigger_than_one_step
FROM s
JOIN channels c ON c.id = s.channel_id
WHERE s.prev_subs IS NOT NULL
  AND s.subscribers < s.prev_subs
  AND s.subscribers > 0
ORDER BY (s.subscribers - s.prev_subs) ASC
LIMIT 500;

-- Retro-edits: videos carrying more than one distinct title, with the A/B-rotation cause
-- separated out. A second title does NOT always mean the creator edited anything --
-- YouTube also rotates title+thumbnail bundles, which video_variants records.
SELECT c.handle,
       t.video_id,
       count(*)                    AS distinct_titles,
       min(t.first_seen_at)        AS first_title_seen,
       max(t.first_seen_at)        AS last_title_seen,
       v.published_at,
       -- Unobservable for archive videos: our first title observation is the onboarding
       -- backfill, not the publication, so the "lag" would just be the video's age.
       (v.published_at >= ch.inserted_at) AS lag_is_observable,
       EXISTS (SELECT 1 FROM video_variants vv
                WHERE vv.video_id = t.video_id
                GROUP BY vv.video_id HAVING count(*) > 1) AS under_ab_rotation
FROM video_titles t
JOIN videos   v  ON v.id = t.video_id
JOIN channels c  ON c.id = v.channel_id
JOIN channels ch ON ch.id = v.channel_id
GROUP BY c.handle, t.video_id, v.published_at, ch.inserted_at
HAVING count(*) > 1
ORDER BY count(*) DESC, c.handle;
