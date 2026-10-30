-- hof: videos mentioning "Gastspiel" (title version, description version, transcript), per channel; Hühner, Traktor, the Gastspiel-2025 talks, the podcast quote
-- quiet: hits per video and source
CREATE OR REPLACE TEMP VIEW gs_hits AS
SELECT v.id, v.key, v.pub_berlin, 'title' AS src FROM vv v
  WHERE EXISTS (SELECT 1 FROM video_titles t WHERE t.video_id = v.id AND lower(t.title) LIKE '%gastspiel%')
UNION ALL
SELECT v.id, v.key, v.pub_berlin, 'description' FROM vv v
  WHERE EXISTS (SELECT 1 FROM video_descriptions d WHERE d.video_id = v.id AND lower(d.description) LIKE '%gastspiel%')
UNION ALL
SELECT v.id, v.key, v.pub_berlin, 'spoken' FROM vv v
  WHERE EXISTS (SELECT 1 FROM transcript_segments s WHERE s.video_id = v.id AND lower(s.text) LIKE '%gastspiel%');

-- 1. every video with a hit, earliest first (to see the 2021 outlier and the first real mention)
SELECT id, key, pub_berlin::date AS day, list(src ORDER BY src) AS sources
FROM gs_hits GROUP BY id, key, pub_berlin ORDER BY pub_berlin LIMIT 12;

-- 2. per channel, without hits before 2025 (no event before 2025)
SELECT key, count(DISTINCT id) AS videos,
       count(DISTINCT id) FILTER (WHERE src = 'title') AS in_title,
       count(DISTINCT id) FILTER (WHERE src = 'description') AS in_description,
       count(DISTINCT id) FILTER (WHERE src = 'spoken') AS spoken,
       min(pub_berlin)::date AS first_day, max(pub_berlin)::date AS last_day
FROM gs_hits WHERE pub_berlin >= TIMESTAMP '2025-01-01' GROUP BY key ORDER BY videos DESC;
SELECT count(DISTINCT id) AS videos, count(DISTINCT key) AS channels, min(pub_berlin)::date AS first_mention
FROM gs_hits WHERE pub_berlin >= TIMESTAMP '2025-01-01';

-- 3. the hits before 2025 with their transcript text
SELECT h.id, h.key, h.pub_berlin::date, s.text
FROM gs_hits h JOIN transcript_segments s ON s.video_id = h.id AND lower(s.text) LIKE '%gastspiel%'
WHERE h.pub_berlin < TIMESTAMP '2025-01-01';

-- 4. hidden channels with "Gastspiel" (must not be on the slide; just to know)
SELECT k.channel_id, count(*) AS videos FROM videos v JOIN k_ch k ON k.channel_id = v.channel_id
WHERE NOT k.visible AND (lower(v.title) LIKE '%gastspiel%'
   OR EXISTS (SELECT 1 FROM video_descriptions d WHERE d.video_id = v.id AND lower(d.description) LIKE '%gastspiel%'))
GROUP BY 1;

-- 5. Hühner (Hühner, Hühnerstall, Hühnerklappe ...) in title, description or transcript, per channel
WITH h AS (
  SELECT v.id, v.key FROM vv v
  WHERE EXISTS (SELECT 1 FROM video_titles t WHERE t.video_id = v.id AND lower(t.title) LIKE '%hühner%')
     OR EXISTS (SELECT 1 FROM video_descriptions d WHERE d.video_id = v.id AND lower(d.description) LIKE '%hühner%')
     OR EXISTS (SELECT 1 FROM transcript_segments s WHERE s.video_id = v.id AND lower(s.text) LIKE '%hühner%')
)
SELECT key, count(*) AS videos, sum(count(*)) OVER () AS total FROM h GROUP BY key ORDER BY videos DESC LIMIT 6;

-- 6. Traktor in the transcripts: segments and videos (the slide's "17-mal gehört")
SELECT count(*) AS segments, count(DISTINCT s.video_id) AS videos
FROM transcript_segments s JOIN vv v ON v.id = s.video_id WHERE lower(s.text) LIKE '%traktor%';
SELECT v.key, v.id, s.start_s, s.text
FROM transcript_segments s JOIN vv v ON v.id = s.video_id WHERE lower(s.text) LIKE '%traktor%' ORDER BY v.key, v.id, s.start_s;

-- 7. the Gastspiel 2025 talks and the event date (videos around late Oct 2025 that mention the event)
SELECT v.key, v.id, v.title, v.pub_berlin FROM vv v
WHERE lower(v.title) LIKE '%gastspiel%' OR v.id IN ('0HY5JNaloXY', 'HoFJAQi3LE8')
ORDER BY v.pub_berlin;
SELECT v.key, v.id, v.title, v.pub_berlin FROM vv v
WHERE v.pub_berlin BETWEEN TIMESTAMP '2025-10-20' AND TIMESTAMP '2025-11-02' AND v.key IN ('spiel_und_zeug', 'flotomation', 'smarterkram', 'simon42')
ORDER BY v.pub_berlin;

-- 8. the podcast quote: channel, title, date, transcript segment
SELECT v.key, v.title, v.pub_berlin, s.start_s, s.text
FROM vv v JOIN transcript_segments s ON s.video_id = v.id
WHERE v.id = 'OD8XKAtuRmA' AND (lower(s.text) LIKE '%größte%' OR lower(s.text) LIKE '%ifa%');
SELECT v.key, v.title, v.pub_berlin FROM vv v WHERE v.id = 'OD8XKAtuRmA';
SELECT d.description FROM video_descriptions d WHERE d.video_id = 'OD8XKAtuRmA' LIMIT 1;
