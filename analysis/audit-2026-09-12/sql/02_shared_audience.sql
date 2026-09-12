-- Documentation of the shared-audience network in groups/, as SQL.
-- Computed in pandas against the snapshot; this is the readable equivalent, and it is
-- also roughly what apps/worker/src/jobs/analyze-network.ts caches into analysis_network.
--
-- The edge weight is size-normalised (cosine on commenter sets). Raw overlap counts would
-- simply rank channels by size: the corpus spans a 4,000x range in subscribers and a
-- ~200x range in how many comments we fetched per channel -- and fetch coverage is OUR
-- scheduler's behaviour, not the audience's. That unevenness is a confounder this query
-- reduces but does not remove.
--
-- Also note what an overlap does and does not mean. All 47 channels cover the same German
-- smart-home niche, so a genuinely engaged viewer commenting on a dozen of them is the
-- expected case, not a suspicious one. The audit computes the expected overlap for an
-- engaged niche viewer before treating any account as implausible.
WITH ca AS (
  SELECT DISTINCT v.channel_id, cm.author_channel_id
  FROM comments cm
  JOIN videos v ON v.id = cm.video_id
  WHERE cm.author_channel_id IS NOT NULL
    AND cm.author_is_creator IS NOT TRUE      -- drop creators commenting on themselves
),
sz AS (
  SELECT channel_id, count(*)::numeric AS n FROM ca GROUP BY 1
)
SELECT a.channel_id AS channel_a,
       ha.handle    AS handle_a,
       b.channel_id AS channel_b,
       hb.handle    AS handle_b,
       count(*)                            AS shared_commenters,
       count(*) / sqrt(sa.n * sb.n)        AS cosine,
       count(*) / (sa.n + sb.n - count(*)) AS jaccard
FROM ca a
JOIN ca b ON b.author_channel_id = a.author_channel_id
         AND b.channel_id > a.channel_id
JOIN sz sa ON sa.channel_id = a.channel_id
JOIN sz sb ON sb.channel_id = b.channel_id
JOIN channels ha ON ha.id = a.channel_id
JOIN channels hb ON hb.id = b.channel_id
GROUP BY a.channel_id, ha.handle, b.channel_id, hb.handle, sa.n, sb.n
ORDER BY cosine DESC;

-- How many of the 47 channels does each commenter appear on? The tail of this
-- distribution is the "cross-channel account" set -- interesting, but see the caveat
-- above before reading it as automation.
WITH ca AS (
  SELECT DISTINCT v.channel_id, cm.author_channel_id
  FROM comments cm
  JOIN videos v ON v.id = cm.video_id
  WHERE cm.author_channel_id IS NOT NULL
)
SELECT n_channels, count(*) AS accounts
FROM (SELECT author_channel_id, count(*) AS n_channels FROM ca GROUP BY 1) x
GROUP BY n_channels
ORDER BY n_channels DESC;
