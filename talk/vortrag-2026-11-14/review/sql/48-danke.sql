-- danke: gratitude hits and comment total over the 39 channels from analysis_comments_channel, ranking of the intents, share of creator replies, cross-check with comment_counts
-- quiet: one row per visible channel
CREATE OR REPLACE TEMP VIEW acc AS
SELECT k.key, a.generated_at, a.data FROM analysis_comments_channel a JOIN vch k ON k.channel_id = a.channel_id;

-- 1. totals over the 39 channels
SELECT count(*) AS channels, min(generated_at) AS oldest_gen, max(generated_at) AS newest_gen,
       sum((data->>'$.totalComments')::bigint) AS total_comments,
       sum((data->>'$.fetchedReplies')::bigint) AS fetched_replies,
       sum((data->>'$.creatorReplies')::bigint) AS creator_replies,
       sum((data->>'$.heartedCount')::bigint) AS hearted,
       sum((data->>'$.intentsTotal.gratitude')::bigint) AS gratitude,
       sum((data->>'$.intentsTotal.disappointment')::bigint) AS disappointment
FROM acc;

-- 2. all ten intents, summed and ranked
SELECT intent, sum(hits) AS hits, round(100.0 * sum(hits) / (SELECT sum((data->>'$.totalComments')::bigint) FROM acc), 2) AS per_100
FROM (SELECT key, unnest(json_keys(data->'$.intentsTotal')) AS intent, data FROM acc) x,
     LATERAL (SELECT (x.data->'$.intentsTotal'->>x.intent)::bigint AS hits)
GROUP BY intent ORDER BY hits DESC;

-- 3. positive / negative share (sentiment, a different measure), comment-weighted
SELECT round(sum((data->>'$.positivePct')::double * (data->>'$.totalComments')::bigint) / sum((data->>'$.totalComments')::bigint), 1) AS positive_pct,
       round(sum((data->>'$.negativePct')::double * (data->>'$.totalComments')::bigint) / sum((data->>'$.totalComments')::bigint), 1) AS negative_pct
FROM acc;

-- 4. cross-check: comments fetched per video (comment_counts) for the 39 channels
SELECT sum(c.total_fetched) AS comment_counts_total FROM comment_counts c JOIN vv v ON v.id = c.video_id;

-- 5. channels where creator replies are a large share of all comments (their own "Danke" counts too)
SELECT key, (data->>'$.totalComments')::bigint AS total, (data->>'$.creatorReplies')::bigint AS creator_replies,
       round(100.0 * (data->>'$.creatorReplies')::bigint / (data->>'$.totalComments')::bigint, 1) AS creator_pct,
       (data->>'$.intentsTotal.gratitude')::bigint AS gratitude
FROM acc ORDER BY creator_replies DESC LIMIT 6;
