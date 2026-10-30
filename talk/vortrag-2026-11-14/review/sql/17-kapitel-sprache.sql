-- 17 kapitel-sprache: how many transcripts and spoken words the 39 channels have (headline "17 Mio. Wörter aus 8.097 Transkripten", "29-mal Krieg und Frieden")
-- transcript coverage of the visible channels
SELECT count(*) AS videos_39,
       count(t.video_id) AS transcript_rows,
       count(t.video_id) FILTER (WHERE NOT t.no_transcript) AS with_transcript,
       count(t.video_id) FILTER (WHERE NOT t.no_transcript AND t.is_generated) AS auto_generated,
       count(t.video_id) FILTER (WHERE NOT t.no_transcript AND NOT t.is_generated) AS manual,
       count(t.video_id) FILTER (WHERE NOT t.no_transcript AND t.lang <> 'de') AS not_german
FROM vv LEFT JOIN transcripts t ON t.video_id = vv.id;

-- videos with segments in the helper table, and words = letter sequences (hyphen words count once)
WITH seg AS (
  SELECT s.video_id, len(regexp_extract_all(lower(s.text), '[a-zäöüß0-9]+(?:-[a-zäöüß0-9]+)*')) AS w
  FROM transcript_segments s JOIN vv ON vv.id = s.video_id
)
SELECT count(DISTINCT video_id) AS videos_with_segments, sum(w) AS words,
       round(sum(w) / 587287.0, 2) AS krieg_und_frieden
FROM seg;

-- the same with letters only (no digits)
WITH seg AS (
  SELECT s.video_id, len(regexp_extract_all(lower(s.text), '[a-zäöüß]+')) AS w
  FROM transcript_segments s JOIN vv ON vv.id = s.video_id
)
SELECT count(DISTINCT video_id) AS videos, sum(w) AS words_letters_only FROM seg;

-- analysis_video coverage (the text analysis the kiosk uses) for the 39 channels
SELECT count(*) AS analysis_video_rows,
       sum((data->>'tokenCount')::bigint) AS token_count_sum,
       count(*) FILTER (WHERE (data->>'tokenCount')::bigint > 0) AS with_tokens
FROM analysis_video a JOIN vv ON vv.id = a.video_id;
