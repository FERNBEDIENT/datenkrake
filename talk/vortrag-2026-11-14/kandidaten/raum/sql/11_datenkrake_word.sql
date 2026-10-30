-- R11 The word "Datenkrake" in 17 million spoken words: six videos, always about Google or
-- Amazon, and once in Spiel und Zeug's Q&A six days after our collector started (2026-05-25).
SELECT count(DISTINCT s.video_id) AS videos, count(*) AS segments
FROM transcript_segments s JOIN videos v ON v.id = s.video_id JOIN vis ON vis.channel_id = v.channel_id
WHERE regexp_matches(lower(s.text), 'datenkrake');

-- each hit with three caption segments either side
WITH h AS (
  SELECT s.video_id, s.idx FROM transcript_segments s JOIN videos v ON v.id = s.video_id
  JOIN vis ON vis.channel_id = v.channel_id
  WHERE regexp_matches(lower(s.text), 'datenkrake'))
SELECT vis.name, v.published_at::date AS published, v.title, string_agg(s.text, ' ' ORDER BY s.idx) AS context
FROM h JOIN transcript_segments s ON s.video_id = h.video_id AND s.idx BETWEEN h.idx - 3 AND h.idx + 3
JOIN videos v ON v.id = h.video_id JOIN vis ON vis.channel_id = v.channel_id
GROUP BY vis.name, v.published_at, v.title, h.video_id, h.idx ORDER BY v.published_at;

-- first observation by our collector (start of the Datenkrake)
SELECT min(observed_at) AS first_video_stats_row FROM video_stats;

-- the same word in titles and descriptions of the 39 channels
SELECT vis.name, v.published_at::date, v.title FROM videos v JOIN vis ON vis.channel_id = v.channel_id
WHERE v.title ILIKE '%datenkrake%';

-- check from the raw transcripts JSON instead of the flattened segments
SELECT vis.name, count(*) AS videos FROM transcripts t JOIN videos v ON v.id = t.video_id JOIN vis ON vis.channel_id = v.channel_id
WHERE t.segments::varchar ILIKE '%datenkrake%' GROUP BY 1 ORDER BY 1;
