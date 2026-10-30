-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/06b_k06_spelling.sql --limit 60
-- K06 break attempt: is the rise in the narrow definition a caption-spelling effect?
-- Count "video beschreibung" (two words) vs "videobeschreibung" (one word) per upload year, long videos with transcript.
CREATE TEMP TABLE d AS
SELECT s.video_id, v.key, v.short, year(v.pub_local) AS yr, any_value(t.is_generated) AS gen,
       string_agg(lower(s.text), ' ' ORDER BY s.idx) AS doc
FROM transcript_segments s JOIN v ON v.id = s.video_id LEFT JOIN transcripts t ON t.video_id = s.video_id GROUP BY ALL;
SELECT yr, count(*) AS long_videos,
       sum(len(regexp_extract_all(doc, 'video beschreibung'))) AS two_words,
       sum(len(regexp_extract_all(doc, 'videobeschreibung'))) AS one_word,
       round(100.0*avg(regexp_matches(doc, 'video beschreibung')::INT),1) AS pct_videos_two_words,
       round(100.0*avg(regexp_matches(doc, 'videobeschreibung')::INT),1) AS pct_videos_one_word,
       round(100.0*avg(gen::INT),1) AS pct_auto_captions
FROM d WHERE NOT short AND yr >= 2017 GROUP BY 1 ORDER BY 1;
-- same comparison inside one channel with long history (all channels with both spellings, by year)
SELECT key, yr, sum(len(regexp_extract_all(doc, 'video beschreibung'))) AS two_words, sum(len(regexp_extract_all(doc, 'videobeschreibung'))) AS one_word
FROM d WHERE NOT short AND key IN ('smarthomeassistent','spiel_und_zeug','technik_inside','smarthome_yourself') AND yr >= 2019 GROUP BY 1, 2 ORDER BY 1, 2;
-- speaking time, second way: words of every hit / global median speaking rate 2.83 words per second
WITH h AS (SELECT unnest(regexp_extract_all(doc, '(unten |hier |direkt )?(in|aus|unter) (der|die|den|dem|meiner|meine|unserer) (video ?|info ?)?beschreibung|video ?beschreibung|info ?box')) AS hit FROM d)
SELECT count(*) AS hits, sum(len(string_split(trim(hit), ' '))) AS words, round(sum(len(string_split(trim(hit), ' '))) / 2.83 / 60, 1) AS minutes_at_2_83wps,
       round(avg(len(string_split(trim(hit), ' '))), 2) AS words_per_hit FROM h;
-- hand sample, 2024-2026: 20 contexts of the broad pointer, to read
SELECT key, yr, regexp_extract(doc, '.{0,50}((in|aus|unter) (der|die|den|dem|meiner|meine|unserer) (video ?|info ?)?beschreibung|video ?beschreibung|info ?box).{0,40}', 0) AS ctx
FROM d WHERE NOT short AND yr >= 2024 AND regexp_matches(doc, '(in|aus|unter) (der|die|den|dem|meiner|meine|unserer) (video ?|info ?)?beschreibung|video ?beschreibung|info ?box') ORDER BY hash(video_id) LIMIT 20;
