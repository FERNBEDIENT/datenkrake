-- R04 Who in the room has uploaded the most videos: smartrev.
-- Two sources: our video list (videos, every public video we found on the channel page)
-- and YouTube's own counter (channel_stats.video_count, latest poll).
WITH yt AS (
  SELECT channel_id, arg_max(video_count, observed_at) AS yt_video_count,
         arg_max(subscribers, observed_at) AS subscribers, max(observed_at) AS polled
  FROM channel_stats GROUP BY 1)
SELECT r.name, count(v.id) AS videos, yt.yt_video_count,
       count(v.id) FILTER (WHERE NOT v.is_short) AS longform,
       count(v.id) FILTER (WHERE v.is_short) AS shorts,
       round(sum(v.duration_s) FILTER (WHERE NOT v.is_short) / 3600.0) AS hours_longform,
       yt.subscribers, yt.polled
FROM room r JOIN videos v ON v.channel_id = r.channel_id JOIN yt ON yt.channel_id = r.channel_id
GROUP BY r.name, yt.yt_video_count, yt.subscribers, yt.polled
ORDER BY videos DESC;

-- rank of smartrev among all 39 visible channels
SELECT vis.name, count(*) AS videos, rank() OVER (ORDER BY count(*) DESC) AS rnk
FROM videos v JOIN vis ON vis.channel_id = v.channel_id GROUP BY 1 ORDER BY videos DESC LIMIT 5;
