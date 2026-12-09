-- Likes (votes_text) on image posts vs text-only posts, polls excluded. Within channel, channels with >= 2 of each.
WITH a AS (
  SELECT c.title AS channel,
         CASE WHEN json_type(p.data->'$.poll') = 'OBJECT' THEN 'poll'
              WHEN json_array_length(p.data->'$.images') > 0 THEN 'image' ELSE 'text' END AS kind,
         TRY_CAST(replace(regexp_extract(p.votes_text, '^[0-9.]+'), '.', '') AS DOUBLE) AS likes
  FROM channel_posts p JOIN channels c ON c.id = p.channel_id
)
SELECT kind, count(*) AS posts, round(100.0 * count(*) / sum(count(*)) OVER (), 1) AS pct, median(likes) AS median_likes
FROM a GROUP BY 1 ORDER BY 1;
WITH a AS (
  SELECT c.title AS channel,
         CASE WHEN json_type(p.data->'$.poll') = 'OBJECT' THEN 'poll'
              WHEN json_array_length(p.data->'$.images') > 0 THEN 'image' ELSE 'text' END AS kind,
         TRY_CAST(replace(regexp_extract(p.votes_text, '^[0-9.]+'), '.', '') AS DOUBLE) AS likes
  FROM channel_posts p JOIN channels c ON c.id = p.channel_id
), g AS (
  SELECT channel,
         median(likes) FILTER (WHERE kind = 'image') AS med_img, count(likes) FILTER (WHERE kind = 'image') AS n_img,
         median(likes) FILTER (WHERE kind = 'text') AS med_txt, count(likes) FILTER (WHERE kind = 'text') AS n_txt
  FROM a GROUP BY 1
)
SELECT count(*) AS channels, count(*) FILTER (WHERE med_img > med_txt) AS image_higher,
       median(med_img / med_txt) AS median_ratio
FROM g WHERE n_img >= 2 AND n_txt >= 2;
-- max images per post, and posts with an attached video
SELECT max(json_array_length(data->'$.images')) AS max_images,
       count(*) FILTER (WHERE json_type(data->'$.video') = 'OBJECT') AS video_posts
FROM channel_posts;
