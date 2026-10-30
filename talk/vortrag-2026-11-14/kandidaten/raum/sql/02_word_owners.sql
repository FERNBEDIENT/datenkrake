-- R02 Words with one owner: "offenbar" (Spiel und Zeug) and "Däumchen" (smartrev).
-- Tokens = runs of letters a-z, ä, ö, ü, ß in the lower-cased transcript of each video
-- (auto captions mostly), all 39 visible channels. A word "belongs" to the channel that
-- says the largest share of all its uses.

CREATE OR REPLACE TEMP TABLE vt AS
SELECT s.video_id, v.channel_id, lower(string_agg(s.text, ' ' ORDER BY s.idx)) AS txt
FROM transcript_segments s JOIN videos v ON v.id = s.video_id
JOIN vis ON vis.channel_id = v.channel_id
GROUP BY 1, 2;

CREATE OR REPLACE TEMP TABLE tok AS
SELECT video_id, channel_id, unnest(regexp_extract_all(txt, '[a-zäöüß]+')) AS w FROM vt;

SELECT count(DISTINCT video_id) AS transcribed_videos, count(*) AS tokens FROM tok;

-- words with at least 150 uses whose top channel says at least 90 % of them and is in the room
WITH c AS (SELECT w, channel_id, count(*) n, count(DISTINCT video_id) vids FROM tok GROUP BY 1, 2),
t AS (SELECT w, sum(n) total, count(*) channels FROM c GROUP BY 1)
SELECT c.w AS word, vis.name AS owner, c.n AS owner_uses, t.total AS all_uses,
       round(100.0 * c.n / t.total, 1) AS owner_pct, c.vids AS owner_videos, t.channels
FROM c JOIN t USING (w) JOIN vis ON vis.channel_id = c.channel_id
WHERE t.total >= 150 AND length(c.w) >= 4 AND c.n >= 0.9 * t.total AND vis.in_room
ORDER BY owner_pct DESC;

-- the two stage words: every channel that says them
SELECT tok.w AS word, vis.name, count(*) AS uses, count(DISTINCT tok.video_id) AS videos
FROM tok JOIN vis ON vis.channel_id = tok.channel_id
WHERE tok.w IN ('offenbar', 'däumchen')
GROUP BY 1, 2 ORDER BY 1, 3 DESC;

-- how many of the owner's transcribed videos contain the word
SELECT 'offenbar' AS word, count(DISTINCT video_id) FILTER (WHERE w = 'offenbar') AS videos_with_word,
       count(DISTINCT video_id) AS transcribed_videos
FROM tok WHERE channel_id = 'UCM1jNA8DM90LE4ywxBe8RmA'
UNION ALL
SELECT 'däumchen', count(DISTINCT video_id) FILTER (WHERE w = 'däumchen'), count(DISTINCT video_id)
FROM tok WHERE channel_id = 'UCNvXHh8fiVdYo4NkbHph-9w';

-- share of all tokens that each owner contributes (the base rate to compare with)
SELECT vis.name, count(*) AS tokens, round(100.0 * count(*) / (SELECT count(*) FROM tok), 1) AS pct_of_all_tokens
FROM tok JOIN vis ON vis.channel_id = tok.channel_id
WHERE vis.name IN ('Spiel und Zeug', 'smartrev') GROUP BY 1;

-- every year since the word appeared: uses per year
SELECT vis.name, year(v.published_at) AS yr, tok.w AS word, count(*) AS uses
FROM tok JOIN videos v ON v.id = tok.video_id JOIN vis ON vis.channel_id = tok.channel_id
WHERE (tok.w = 'offenbar' AND tok.channel_id = 'UCM1jNA8DM90LE4ywxBe8RmA')
   OR (tok.w = 'däumchen' AND tok.channel_id = 'UCNvXHh8fiVdYo4NkbHph-9w')
GROUP BY 1, 2, 3 ORDER BY 3, 2;

-- softer owners in the room (50 to 90 %), for the notes
WITH c AS (SELECT w, channel_id, count(*) n FROM tok GROUP BY 1, 2),
t AS (SELECT w, sum(n) total FROM c GROUP BY 1)
SELECT c.w AS word, vis.name AS owner, c.n AS owner_uses, t.total AS all_uses, round(100.0 * c.n / t.total, 1) AS owner_pct
FROM c JOIN t USING (w) JOIN vis ON vis.channel_id = c.channel_id
WHERE c.w IN ('letztendlich', 'letztlich', 'wesentlichen', 'schlussendlich', 'betrifft', 'definitiv', 'prinzipiell', 'zweifelsfall')
  AND c.n = (SELECT max(n) FROM c c2 WHERE c2.w = c.w)
ORDER BY owner_pct DESC;
