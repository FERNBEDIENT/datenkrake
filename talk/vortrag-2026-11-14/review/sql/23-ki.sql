-- 23 ki: spoken „KI“ per upload year (headline "2021 fiel „KI“ alle 109.000 Wörter, 2026 schon alle 2.700"; end label 37 je 100.000; simon42 26.12.2022, 26 Tage nach ChatGPT)
-- quiet
CREATE OR REPLACE TEMP TABLE kt AS
SELECT vv.key, s.video_id, year(vv.pub_berlin) AS yr, s.text,
       len(regexp_extract_all(lower(s.text), '[a-zäöüß]+')) AS words,
       -- (a) "ki" as a letter run, case-insensitive: also counts the KI in "KI-Assistent"
       len(regexp_extract_all(lower(s.text), '(?:^|[^a-zäöüß])ki(?:[^a-zäöüß]|$)')) AS ki_any,
       -- (b) "ki" as a whitespace token of its own (punctuation trimmed), compounds with hyphen not counted
       (SELECT count(*) FROM unnest(string_split_regex(lower(s.text), '\s+')) u(t)
        WHERE regexp_replace(u.t, '^[^a-zäöüß]+|[^a-zäöüß]+$', '', 'g') = 'ki') AS ki_word,
       -- (c) upper-case "KI" only (case-sensitive), to see whether the capitalisation of the captions matters
       len(regexp_extract_all(s.text, '(?:^|[^A-Za-zÄÖÜäöüß])KI(?:[^A-Za-zÄÖÜäöüß]|$)')) AS ki_upper,
       len(regexp_extract_all(lower(s.text), 'künstliche[rnms]? intelligenz')) AS kuenstlich,
       regexp_matches(s.text, '[A-ZÄÖÜ]') AS has_upper
FROM transcript_segments s JOIN vv ON vv.id = s.video_id;

-- per upload year: words, mentions, words per mention, mentions per 100k words, for each way of counting
SELECT yr, sum(words) AS words,
       sum(ki_word + kuenstlich) AS ki_b,
       round(sum(words) / nullif(sum(ki_word + kuenstlich), 0)) AS words_per_ki_b,
       round(100000.0 * sum(ki_word + kuenstlich) / sum(words), 2) AS per100k_b,
       sum(ki_any + kuenstlich) AS ki_a,
       round(sum(words) / nullif(sum(ki_any + kuenstlich), 0)) AS words_per_ki_a,
       round(100000.0 * sum(ki_any + kuenstlich) / sum(words), 2) AS per100k_a,
       sum(ki_upper) AS ki_upper_only,
       round(avg(has_upper::int), 2) AS share_segments_with_capitals
FROM kt WHERE yr >= 2017 GROUP BY yr ORDER BY yr;

-- simon42's question: title and publish date in Berlin, days after ChatGPT (30.11.2022)
SELECT id, title, published_at AS utc, pub_berlin, date_diff('day', DATE '2022-11-30', pub_berlin::date) AS days_after
FROM vv WHERE key = 'simon42' AND title ILIKE '%chatgpt%' ORDER BY published_at LIMIT 3;

-- first video of any of the 39 channels with ChatGPT in the title (is simon42's the first?)
SELECT key, title, pub_berlin FROM vv WHERE title ILIKE '%chatgpt%' OR title ILIKE '%chat gpt%' ORDER BY published_at LIMIT 3;

-- every hit of the pipeline's pattern in 2021 uploads (the year the headline uses): are they all KI?
SELECT vv.key, vv.id, s.text
FROM transcript_segments s JOIN vv ON vv.id = s.video_id
WHERE year(vv.pub_berlin) = 2021
  AND (regexp_matches(lower(s.text), '(^|[^a-zäöüß0-9])ki([^a-zäöüß0-9]|$)') OR regexp_matches(lower(s.text), 'künstliche[n]? intelligenz'))
ORDER BY vv.key;
