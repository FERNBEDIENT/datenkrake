-- Storyboard (scrubber preview) frame interval by video length. sheet_count = 0 rows are
-- 'no storyboard available' sentinels and are excluded. Shorts are never fetched.
SELECT interval_ms, 60000 / interval_ms AS frames_per_minute, count(*) AS videos,
       min(v.duration_s) AS min_dur_s, max(v.duration_s) AS max_dur_s,
       min(total_frames) AS min_frames, max(total_frames) AS max_frames
FROM video_storyboard s JOIN videos v ON v.id = s.video_id
WHERE s.sheet_count > 0 GROUP BY 1 ORDER BY 1;
-- totals
SELECT count(*) FILTER (WHERE sheet_count > 0) AS videos_with_storyboard,
       count(*) FILTER (WHERE sheet_count = 0) AS sentinels,
       sum(total_frames) FILTER (WHERE sheet_count > 0) AS total_frames, sum(sheet_count) AS total_sheets,
       count(*) FILTER (WHERE sheet_count = 0 AND total_frames > 0) AS sentinels_with_stale_frames
FROM video_storyboard;
-- second angle: total_frames vs duration / interval (off by one = first frame at 0 s)
SELECT abs(total_frames - ceil(duration_s * 1000.0 / interval_ms)) AS diff, count(*) AS n
FROM video_storyboard s JOIN videos v ON v.id = s.video_id WHERE sheet_count > 0 GROUP BY 1 ORDER BY 2 DESC;
-- the same length gets the same interval on every channel: 15 to 30 min bucket
SELECT interval_ms, count(*) AS n, count(DISTINCT v.channel_id) AS channels
FROM video_storyboard s JOIN videos v ON v.id = s.video_id
WHERE sheet_count > 0 AND v.duration_s BETWEEN 901 AND 1800 GROUP BY 1;
-- overlap zone 701 to 900 s, where 5 s and 10 s both occur
SELECT interval_ms, count(*) AS n, min(v.duration_s) AS min_s, max(v.duration_s) AS max_s
FROM video_storyboard s JOIN videos v ON v.id = s.video_id
WHERE sheet_count > 0 AND v.duration_s BETWEEN 700 AND 900 GROUP BY 1;
