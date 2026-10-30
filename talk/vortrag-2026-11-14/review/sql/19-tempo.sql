-- 19 tempo: spoken words per minute per channel (headline "Jan Pörtner auf 0,75× ist immer noch schneller als smartrev", Techpool fastest, Aber Einfach slowest, median 164)
-- quiet
CREATE OR REPLACE TEMP TABLE pv AS
SELECT s.video_id, vv.key, any_value(t.is_generated) AS auto,
       sum(len(regexp_extract_all(lower(s.text), '[a-zäöüß0-9]+(?:-[a-zäöüß0-9]+)*'))) AS words,
       (max(s.start_s + s.duration_s) - min(s.start_s)) / 60.0 AS span_min
FROM transcript_segments s
JOIN vv ON vv.id = s.video_id
JOIN transcripts t ON t.video_id = s.video_id
GROUP BY s.video_id, vv.key;

-- per channel: mean and median wpm over videos with >= 50 words, >= 30 s span, 40..400 wpm
WITH f AS (
  SELECT *, words / span_min AS wpm FROM pv
  WHERE words >= 50 AND span_min >= 0.5 AND words / span_min BETWEEN 40 AND 400
)
SELECT key, count(*) AS videos, round(avg(wpm), 1) AS mean_wpm, round(median(wpm), 1) AS median_wpm,
       round(avg(auto::int), 2) AS share_auto
FROM f GROUP BY key ORDER BY mean_wpm DESC;

-- n, median of the 39 channel means, Jan Pörtner x 0.75 vs smartrev
WITH f AS (
  SELECT *, words / span_min AS wpm FROM pv
  WHERE words >= 50 AND span_min >= 0.5 AND words / span_min BETWEEN 40 AND 400
), c AS (SELECT key, avg(wpm) AS m FROM f GROUP BY key)
SELECT (SELECT count(*) FROM f) AS n_videos,
       (SELECT count(*) FROM c) AS n_channels,
       round(median(m), 1) AS median_channels,
       round(max(m) FILTER (WHERE key = 'jan_poertner'), 1) AS jp,
       round(0.75 * max(m) FILTER (WHERE key = 'jan_poertner'), 1) AS jp_075,
       round(max(m) FILTER (WHERE key = 'smartrev'), 1) AS smartrev,
       count(*) FILTER (WHERE m < 0.75 * (SELECT m FROM c WHERE key = 'jan_poertner')) AS channels_below_jp075
FROM c;

-- only auto captions: does the story survive without the manual subtitles?
WITH f AS (
  SELECT *, words / span_min AS wpm FROM pv
  WHERE auto AND words >= 50 AND span_min >= 0.5 AND words / span_min BETWEEN 40 AND 400
)
SELECT key, count(*) AS videos, round(avg(wpm), 1) AS mean_wpm FROM f
WHERE key IN ('techpool','jan_poertner','smartrev','aber_einfach','simon42')
GROUP BY key ORDER BY mean_wpm DESC;

-- 24 August split is irrelevant here (no view counts); split by upload year 2025+ (punctuated ASR) instead
WITH f AS (
  SELECT pv.*, words / span_min AS wpm, year(vv.pub_berlin) >= 2025 AS new_asr FROM pv JOIN vv ON vv.id = pv.video_id
  WHERE words >= 50 AND span_min >= 0.5 AND words / span_min BETWEEN 40 AND 400
)
SELECT key, new_asr, count(*) AS videos, round(avg(wpm), 1) AS mean_wpm FROM f
WHERE key IN ('jan_poertner','smartrev','techpool')
GROUP BY ALL ORDER BY key, new_asr;
