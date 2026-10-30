-- 18 einfach: in how many of the videos with transcript does "einfach" fall, and which words fall in more videos (headline "In 77 % aller Videos fällt das Wort „einfach“", "gleichauf: mir und natürlich")
-- quiet
CREATE OR REPLACE TEMP TABLE vw AS
SELECT DISTINCT s.video_id, vv.key, w.word
FROM transcript_segments s
JOIN vv ON vv.id = s.video_id,
     unnest(regexp_extract_all(lower(s.text), '[a-zäöüß]+')) AS w(word);

-- n = videos with transcript
SELECT count(DISTINCT video_id) AS n_videos FROM vw;

-- the words of the slide, counted directly in the transcripts
SELECT word, count(*) AS videos, round(100.0 * count(*) / 8097, 2) AS pct, count(DISTINCT key) AS channels
FROM vw WHERE word IN ('einfach','mir','natürlich','ganze','video','bis','gut','gerade','sagen','bisschen')
GROUP BY word ORDER BY videos DESC;

-- top 60 words by number of videos, no filter: what "einfach" has to beat
SELECT word, count(*) AS videos, round(100.0 * count(*) / 8097, 1) AS pct
FROM vw GROUP BY word ORDER BY videos DESC LIMIT 60;

-- "einfach" per channel present by default: does it really fall at all 39 channels?
SELECT count(DISTINCT key) AS channels_with_einfach FROM vw WHERE word = 'einfach';

-- the kiosk's own exclusion list (packages/analysis/src/stopwords.ts: STOPWORDS and FILLERS, words of 3+ letters),
-- applied to the direct count: the true top 10 under the slide's own rule
WITH src AS (SELECT content FROM read_text('packages/analysis/src/stopwords.ts')),
stop AS (SELECT DISTINCT unnest(regexp_extract_all(content, '"([^"]+)"', 1)) AS word FROM src)
SELECT word, count(*) AS videos, round(100.0 * count(*) / 8097, 1) AS pct, count(DISTINCT key) AS channels
FROM vw WHERE length(word) > 2 AND word NOT IN (SELECT word FROM stop)
GROUP BY word ORDER BY videos DESC LIMIT 10;
