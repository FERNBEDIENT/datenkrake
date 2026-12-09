-- Longest post (characters of data.text)
SELECT p.id, c.title, length(p.data->>'$.text') AS chars, p.published_text FROM channel_posts p JOIN channels c ON c.id = p.channel_id
ORDER BY chars DESC LIMIT 3;
-- Most liked post
SELECT p.id, c.title, p.votes_text, p.published_text, left(p.data->>'$.text', 80) AS text FROM channel_posts p JOIN channels c ON c.id = p.channel_id
ORDER BY TRY_CAST(replace(regexp_extract(p.votes_text, '^[0-9.]+'), '.', '') AS DOUBLE) DESC NULLS LAST LIMIT 3;
-- Oldest posts by displayed age
SELECT p.id, c.title, p.published_text, left(p.data->>'$.text', 80) AS text FROM channel_posts p JOIN channels c ON c.id = p.channel_id
WHERE p.published_text LIKE 'vor 6 Jahren%';
-- Channel with the longest posts (median chars, >= 5 posts)
SELECT c.title, count(*) AS posts, median(length(p.data->>'$.text')) AS median_chars FROM channel_posts p JOIN channels c ON c.id = p.channel_id
GROUP BY 1 HAVING count(*) >= 5 ORDER BY median_chars DESC LIMIT 3;
-- Edited posts
SELECT count(*) FILTER (WHERE published_text LIKE '%(bearbeitet)%') AS edited, count(*) AS posts FROM channel_posts;
-- Video with the most storyboard sheets / frames
SELECT s.video_id, c.title, v.title, v.duration_s, s.total_frames, s.sheet_count FROM video_storyboard s
JOIN videos v ON v.id = s.video_id JOIN channels c ON c.id = v.channel_id ORDER BY s.sheet_count DESC LIMIT 2;
-- Channel with most storyboard frames
SELECT c.title, count(*) AS videos, sum(total_frames) AS frames FROM video_storyboard s
JOIN videos v ON v.id = s.video_id JOIN channels c ON c.id = v.channel_id WHERE sheet_count > 0 GROUP BY 1 ORDER BY frames DESC LIMIT 2;
-- Video with the most credited tracks
SELECT m.video_id, c.title, v.title, count(*) AS tracks FROM music_tracks m JOIN videos v ON v.id = m.video_id
JOIN channels c ON c.id = v.channel_id WHERE coalesce(m.artist,'') <> '' GROUP BY ALL ORDER BY tracks DESC LIMIT 2;
-- Oldest video with a music credit
SELECT m.video_id, c.title, v.title, v.published_at, m.title AS track, m.artist FROM music_tracks m JOIN videos v ON v.id = m.video_id
JOIN channels c ON c.id = v.channel_id WHERE coalesce(m.artist,'') <> '' AND NOT regexp_matches(m.artist, '^[0-9]{4}$') ORDER BY v.published_at LIMIT 2;
-- Most-tagged person (empty-artist rows)
SELECT m.title, count(*) AS videos, string_agg(DISTINCT c.title, ' / ') AS channels FROM music_tracks m JOIN videos v ON v.id = m.video_id
JOIN channels c ON c.id = v.channel_id WHERE coalesce(m.artist,'') = '' GROUP BY 1 ORDER BY 2 DESC;
-- Most-voted poll per subscriber
WITH s AS (SELECT channel_id, arg_max(subscribers, observed_at) AS subs FROM channel_stats GROUP BY 1)
SELECT p.id, c.title, TRY_CAST(replace(regexp_extract(p.data->>'$.poll.totalVotesText', '^[0-9.]+'), '.', '') AS DOUBLE) AS votes, s.subs,
       round(100.0 * TRY_CAST(replace(regexp_extract(p.data->>'$.poll.totalVotesText', '^[0-9.]+'), '.', '') AS DOUBLE) / s.subs, 2) AS pct_of_subs
FROM channel_posts p JOIN channels c ON c.id = p.channel_id JOIN s ON s.channel_id = p.channel_id
WHERE json_type(p.data->'$.poll') = 'OBJECT' ORDER BY pct_of_subs DESC LIMIT 3;
