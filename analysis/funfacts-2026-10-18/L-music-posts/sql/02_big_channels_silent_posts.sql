-- Channels by current subscribers with their community-post rows and the newest post's displayed age.
-- published_text is relative to captured_at ('vor 5 Jahren'), so the age is coarse.
WITH subs AS (
  SELECT channel_id, arg_max(subscribers, observed_at) AS subscribers FROM channel_stats GROUP BY 1
), posts AS (
  SELECT channel_id, count(*) AS post_rows,
         arg_min(published_text, sort_index) AS newest_post_text,
         max(captured_at) AS last_capture
  FROM channel_posts GROUP BY 1
)
SELECT c.title, s.subscribers, (SELECT count(*) FROM videos v WHERE v.channel_id = c.id) AS videos,
       coalesce(p.post_rows, 0) AS post_rows, p.newest_post_text, p.last_capture
FROM channels c JOIN subs s ON s.channel_id = c.id LEFT JOIN posts p ON p.channel_id = c.id
ORDER BY s.subscribers DESC LIMIT 12;
-- channels with zero post rows
SELECT c.title, (SELECT count(*) FROM videos v WHERE v.channel_id = c.id) AS videos
FROM channels c WHERE c.id NOT IN (SELECT channel_id FROM channel_posts) ORDER BY videos DESC;
