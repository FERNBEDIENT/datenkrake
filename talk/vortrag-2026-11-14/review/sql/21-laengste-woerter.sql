-- 21 laengste-woerter: longest spoken word per channel, no hyphen, no digits (headline "Den Rekord hält Spiel und Zeug mit 40 Buchstaben")
-- Words split at whitespace, punctuation trimmed at both ends; tokens with a hyphen, digit, dot, slash or apostrophe dropped.
-- quiet
CREATE OR REPLACE TEMP TABLE lw AS
SELECT vv.key, s.video_id, t.is_generated AS auto, s.text, w.tok AS word, length(w.tok) AS len
FROM transcript_segments s
JOIN vv ON vv.id = s.video_id
JOIN transcripts t ON t.video_id = s.video_id,
     unnest(string_split_regex(lower(s.text), '\s+')) AS r(raw),
     LATERAL (SELECT regexp_replace(r.raw, '^[^a-zäöüß]+|[^a-zäöüß]+$', '', 'g') AS tok) w
WHERE length(r.raw) >= 25
  AND NOT regexp_matches(w.tok, '[^a-zäöüß]');

-- per channel the longest word (ties alphabetically)
SELECT key, arg_min(word, (-len, word)) AS word, max(len) AS len
FROM lw GROUP BY key ORDER BY len DESC, key;

-- the record word in context: video, caption type, segment text
SELECT key, video_id, auto, len, word, text FROM lw ORDER BY len DESC LIMIT 8;

-- n: videos with transcript of the 39 channels
SELECT count(DISTINCT s.video_id) AS videos FROM transcript_segments s JOIN vv ON vv.id = s.video_id;

-- the analysis_video side (what the kiosk sees): videos with longestWords
SELECT count(*) AS videos_with_longest_words
FROM analysis_video a JOIN vv ON vv.id = a.video_id
WHERE json_array_length(a.data->'longestWords') > 0;

-- upload year of each channel's longest word: are the records mostly from the punctuated ASR (2025+)?
WITH best AS (
  SELECT key, arg_min(video_id, (-len, word)) AS video_id, max(len) AS len FROM lw GROUP BY key
)
SELECT year(vv.pub_berlin) >= 2025 AS asr_2025_plus, count(*) AS channels, max(best.len) AS longest
FROM best JOIN vv ON vv.id = best.video_id GROUP BY 1;

SELECT vv.key, vv.title, vv.pub_berlin FROM vv WHERE vv.id = '8JeIp7MnrxM';
