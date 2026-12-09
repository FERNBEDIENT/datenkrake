-- Poll posts: total poll votes (data.poll.totalVotesText) vs. post likes (votes_text).
-- votes_text is the post's like count as displayed, totalVotesText e.g. '14.344 Stimmen'.
WITH p AS (
  SELECT p.id, c.title AS channel, p.published_text, p.data->>'$.text' AS text,
         TRY_CAST(replace(regexp_extract(p.votes_text, '^[0-9.]+'), '.', '') AS DOUBLE) AS likes,
         TRY_CAST(replace(regexp_extract(p.data->>'$.poll.totalVotesText', '^[0-9.]+'), '.', '') AS DOUBLE) AS poll_votes
  FROM channel_posts p JOIN channels c ON c.id = p.channel_id
  WHERE json_type(p.data->'$.poll') = 'OBJECT'
)
-- overall
SELECT count(*) AS poll_posts, count(likes) AS with_likes,
       count(*) FILTER (WHERE poll_votes > likes) AS votes_gt_likes,
       median(poll_votes / likes) AS median_votes_per_like,
       sum(poll_votes) AS total_votes, sum(likes) AS total_likes_on_polls
FROM p;
-- top polls
WITH p AS (
  SELECT p.id, c.title AS channel, p.published_text, p.data->>'$.text' AS text,
         TRY_CAST(replace(regexp_extract(p.votes_text, '^[0-9.]+'), '.', '') AS DOUBLE) AS likes,
         TRY_CAST(replace(regexp_extract(p.data->>'$.poll.totalVotesText', '^[0-9.]+'), '.', '') AS DOUBLE) AS poll_votes
  FROM channel_posts p JOIN channels c ON c.id = p.channel_id
  WHERE json_type(p.data->'$.poll') = 'OBJECT'
)
SELECT id, channel, poll_votes, likes, round(poll_votes/likes,1) AS ratio, published_text, left(text, 70) AS text
FROM p ORDER BY poll_votes DESC LIMIT 5;
-- second angle, within channel: median poll votes vs median likes of the same channel's non-poll posts
WITH a AS (
  SELECT c.title AS channel, json_type(p.data->'$.poll') = 'OBJECT' AS is_poll,
         TRY_CAST(replace(regexp_extract(p.votes_text, '^[0-9.]+'), '.', '') AS DOUBLE) AS likes,
         TRY_CAST(replace(regexp_extract(p.data->>'$.poll.totalVotesText', '^[0-9.]+'), '.', '') AS DOUBLE) AS poll_votes
  FROM channel_posts p JOIN channels c ON c.id = p.channel_id
), g AS (
  SELECT channel, count(*) FILTER (WHERE is_poll) AS n_poll, count(*) FILTER (WHERE NOT is_poll) AS n_other,
         median(poll_votes) FILTER (WHERE is_poll) AS med_votes,
         median(likes) FILTER (WHERE NOT is_poll) AS med_likes_other
  FROM a GROUP BY 1
)
SELECT count(*) AS channels, count(*) FILTER (WHERE med_votes > med_likes_other) AS votes_higher,
       median(med_votes / med_likes_other) AS median_ratio
FROM g WHERE n_poll >= 2 AND n_other >= 2;
