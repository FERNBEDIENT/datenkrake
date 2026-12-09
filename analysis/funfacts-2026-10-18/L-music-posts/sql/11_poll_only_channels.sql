-- Share of a channel's captured posts that are polls
SELECT c.title, count(*) AS posts, count(*) FILTER (WHERE json_type(p.data->'$.poll') = 'OBJECT') AS polls,
       round(100.0 * count(*) FILTER (WHERE json_type(p.data->'$.poll') = 'OBJECT') / count(*), 1) AS pct
FROM channel_posts p JOIN channels c ON c.id = p.channel_id GROUP BY 1 ORDER BY pct DESC, posts DESC LIMIT 8;
-- poll size
SELECT json_array_length(data->'$.poll.choices') AS choices, count(*) AS n FROM channel_posts
WHERE json_type(data->'$.poll') = 'OBJECT' GROUP BY 1 ORDER BY 1;
