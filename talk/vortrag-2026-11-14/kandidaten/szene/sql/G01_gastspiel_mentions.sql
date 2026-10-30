-- The Gastspiel in the scene's own words: titles (all versions), descriptions (all
-- versions) and transcripts of the 39 kiosk channels. Berlin dates.
-- Excluded by hand: Smart-Live cz4dzTTfkzU (2021, ASR "halte das gastspiel an", not the event).
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

CREATE OR REPLACE TEMP VIEW vb AS
SELECT v.*, vis.title AS ch, timezone('Europe/Berlin', v.published_at::timestamptz)::timestamp AS pb
FROM videos v JOIN vis ON vis.id = v.channel_id;

CREATE OR REPLACE TEMP TABLE hits AS
SELECT DISTINCT video_id, 'title' AS src FROM (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos)
  WHERE lower(title) LIKE '%gastspiel%'
UNION
SELECT DISTINCT video_id, 'description' FROM video_descriptions WHERE lower(description) LIKE '%gastspiel%'
UNION
SELECT DISTINCT video_id, 'transcript' FROM transcript_segments WHERE lower(text) LIKE '%gastspiel%';

DELETE FROM hits WHERE video_id = 'cz4dzTTfkzU';

-- 1. per channel
SELECT vb.ch, count(DISTINCT vb.id) AS videos,
       count(DISTINCT vb.id) FILTER (WHERE h.src = 'title') AS in_title,
       count(DISTINCT vb.id) FILTER (WHERE h.src = 'description') AS in_description,
       count(DISTINCT vb.id) FILTER (WHERE h.src = 'transcript') AS spoken,
       min(vb.pb)::date AS first_d, max(vb.pb)::date AS last_d
FROM hits h JOIN vb ON vb.id = h.video_id GROUP BY 1 ORDER BY 2 DESC;

-- 2. total
SELECT count(DISTINCT vb.id) AS videos, count(DISTINCT vb.channel_id) AS channels,
       min(vb.pb)::date AS first_d
FROM hits h JOIN vb ON vb.id = h.video_id;

-- 3. every video, in order
SELECT vb.pb::date AS d, vb.ch, vb.is_short, vb.was_livestream, vb.duration_s,
       string_agg(DISTINCT h.src, ',') AS where_, vb.id, vb.title
FROM hits h JOIN vb ON vb.id = h.video_id GROUP BY ALL ORDER BY d, vb.ch;

-- 4. the first Gastspiel: date and place, from Spiel und Zeug's own description and speech
SELECT 'description' AS src, v.id, regexp_extract(d.description, 'Lass uns am [^\n]*treffen') AS quote
FROM video_descriptions d JOIN videos v ON v.id = d.video_id WHERE v.id = 'UFRbwFY7z8E'
UNION ALL
SELECT 'transcript', s.video_id, string_agg(s.text, ' ' ORDER BY s.idx)
FROM transcript_segments s WHERE s.video_id = 'c3C56GbcnE8' AND s.idx BETWEEN 4 AND 9 GROUP BY 2;

-- 5. the talks from Gastspiel 2025, uploaded later: how long after the event
SELECT id, pb, title, date_diff('day', DATE '2025-10-25', pb::date) AS days_after_event
FROM vb WHERE id IN ('0HY5JNaloXY', 'HoFJAQi3LE8', 'RD2JjdKEepI') ORDER BY pb;

-- 6. quotes (spoken), with a few segments of context
WITH q(video_id, idx) AS (VALUES ('OD8XKAtuRmA', 171), ('OD8XKAtuRmA', 331), ('JZzcPNDHRh8', 632),
                                 ('c3C56GbcnE8', 7), ('4Mt0bgLghpI', 190), ('1gdZk1LNMNA', 298))
SELECT q.video_id, vb.ch, vb.pb::date AS d, string_agg(s.text, ' ' ORDER BY s.idx) AS context
FROM q JOIN transcript_segments s ON s.video_id = q.video_id AND s.idx BETWEEN q.idx - 2 AND q.idx + 3
JOIN vb ON vb.id = q.video_id GROUP BY ALL ORDER BY d;

-- 7. check of Jan's draft: "PURE Community Liebe" (smarterkram) is about which event?
SELECT v.id, v.pb::date AS d, v.title,
       regexp_extract(d.description, 'Home Assistant Community Meetup in [A-Za-zäöüÜ]+[^!]*') AS what_the_description_says
FROM vb v JOIN video_descriptions d ON d.video_id = v.id WHERE v.id = '1zY6GQdNZn0'
QUALIFY row_number() OVER (ORDER BY d.last_seen_at DESC) = 1;

-- 8. check of Jan's draft: is the "Spiel&Zeug Event gelungen?" stream Flo's longest video?
SELECT id, pb::date AS d, duration_s, round(duration_s / 3600.0, 2) AS hours, was_livestream, title,
       rank() OVER (ORDER BY duration_s DESC) AS rank_in_channel
FROM vb WHERE ch = 'Flotomation | Flo' AND duration_s IS NOT NULL ORDER BY duration_s DESC LIMIT 3;
