-- 20 fuellwoerter: filler-word rate per channel vs the scene (headline "verdrahtet sagt „halt“ 4,8-mal so oft wie die Szene", record Tech:Things „äh“ 12×, 488-mal; „letztlich“ 78 % smarterkram, „letztendlich“ 70 % Jan Pörtner)
-- Tokens by regexp_extract_all and equality, no \b (does not work next to umlauts).
-- quiet
CREATE OR REPLACE TEMP TABLE tok AS
SELECT vv.key, s.video_id, t.is_generated AS auto, w.word
FROM transcript_segments s
JOIN vv ON vv.id = s.video_id
JOIN transcripts t ON t.video_id = s.video_id,
     unnest(regexp_extract_all(lower(s.text), '[a-zäöüß]+')) AS w(word);

-- words per channel and scene
SELECT count(*) AS words_scene, count(DISTINCT video_id) AS videos FROM tok;

-- scene rate per 1000 words of the 12 fillers
WITH tot AS (SELECT count(*) AS n FROM tok)
SELECT word, count(*) AS hits, round(1000.0 * count(*) / any_value(tot.n), 3) AS per_1000
FROM tok, tot
WHERE word IN ('ja','so','mal','also','eben','halt','ähm','äh','quasi','wirklich','eigentlich','irgendwie')
GROUP BY word ORDER BY hits DESC;

-- per channel: the filler with the highest ratio channel rate / scene rate, at least 50 hits
WITH tot AS (SELECT count(*) AS n FROM tok),
chw AS (SELECT key, count(*) AS n FROM tok GROUP BY key),
scene AS (SELECT word, count(*)::double / any_value(tot.n) AS r FROM tok, tot
          WHERE word IN ('ja','so','mal','also','eben','halt','ähm','äh','quasi','wirklich','eigentlich','irgendwie') GROUP BY word),
cw AS (SELECT key, word, count(*) AS hits FROM tok
       WHERE word IN ('ja','so','mal','also','eben','halt','ähm','äh','quasi','wirklich','eigentlich','irgendwie') GROUP BY key, word),
r AS (SELECT cw.key, cw.word, cw.hits, chw.n AS words, (cw.hits::double / chw.n) / scene.r AS ratio
      FROM cw JOIN chw USING (key) JOIN scene USING (word) WHERE cw.hits >= 50)
SELECT key, arg_max(word, ratio) AS word, round(max(ratio), 2) AS ratio, arg_max(hits, ratio) AS hits, any_value(words) AS words
FROM r GROUP BY key ORDER BY ratio DESC;

-- Tech:Things „äh“: from auto or manual captions, in how many videos
SELECT auto, count(DISTINCT video_id) AS videos, count(*) FILTER (WHERE word = 'äh') AS aeh,
       count(DISTINCT video_id) FILTER (WHERE word = 'äh') AS videos_with_aeh
FROM tok WHERE key = 'tech_things' GROUP BY auto;

-- „äh“/„ähm“ in auto vs manual captions, whole scene (does YouTube's ASR write disfluencies at all?)
SELECT auto, count(*) AS words, count(*) FILTER (WHERE word = 'äh') AS aeh, count(*) FILTER (WHERE word = 'ähm') AS aehm,
       round(1000.0 * count(*) FILTER (WHERE word IN ('äh','ähm')) / count(*), 2) AS per_1000
FROM tok GROUP BY auto;

-- „letztlich“ and „letztendlich“: share of the channel that says them most
SELECT word, arg_max(key, c) AS top_channel, max(c) AS top, sum(c) AS total, round(100.0 * max(c) / sum(c), 1) AS pct
FROM (SELECT word, key, count(*) AS c FROM tok WHERE word IN ('letztlich','letztendlich') GROUP BY word, key)
GROUP BY word;

-- ASR switch to punctuated captions for 2025+ uploads: does it change how often „äh“/„ähm“/„halt“ are written?
SELECT year(vv.pub_berlin) >= 2025 AS asr_2025_plus, count(*) AS words,
       round(1000.0 * count(*) FILTER (WHERE word IN ('äh','ähm')) / count(*), 2) AS aeh_aehm_per_1000,
       round(1000.0 * count(*) FILTER (WHERE word = 'halt') / count(*), 2) AS halt_per_1000
FROM tok JOIN vv ON vv.id = tok.video_id WHERE tok.auto GROUP BY 1 ORDER BY 1;

-- Tech:Things (record) and verdrahtet (headline): upload years of their transcribed videos
SELECT tok.key, year(vv.pub_berlin) >= 2025 AS asr_2025_plus, count(DISTINCT video_id) AS videos,
       count(*) FILTER (WHERE word = 'äh') AS aeh, count(*) FILTER (WHERE word = 'ähm') AS aehm,
       count(*) FILTER (WHERE word = 'halt') AS halt, count(*) AS words
FROM tok JOIN vv ON vv.id = tok.video_id
WHERE tok.key IN ('tech_things','verdrahtet','smarterkram','t_flow','tristan','marc_testet') GROUP BY ALL ORDER BY 1, 2;

-- the same ratio (channel rate / scene rate) for „äh“+„ähm“ within the pre-2025 ASR only: does Tech:Things still lead?
WITH t AS (SELECT tok.* FROM tok JOIN vv ON vv.id = tok.video_id WHERE tok.auto AND year(vv.pub_berlin) < 2025),
sc AS (SELECT count(*) FILTER (WHERE word = 'äh')::double / count(*) AS r FROM t)
SELECT key, count(*) AS words, count(*) FILTER (WHERE word = 'äh') AS aeh,
       round((count(*) FILTER (WHERE word = 'äh')::double / count(*)) / any_value(sc.r), 1) AS ratio_aeh
FROM t, sc GROUP BY key HAVING count(*) FILTER (WHERE word = 'äh') >= 50 ORDER BY ratio_aeh DESC LIMIT 6;

-- within the punctuated ASR only (2025+ uploads, auto captions): ratio per channel for „äh“ and „ähm“, at least 50 hits
WITH t AS (SELECT tok.* FROM tok JOIN vv ON vv.id = tok.video_id WHERE tok.auto AND year(vv.pub_berlin) >= 2025),
sc AS (SELECT count(*) FILTER (WHERE word = 'äh')::double / count(*) AS r_aeh,
              count(*) FILTER (WHERE word = 'ähm')::double / count(*) AS r_aehm FROM t)
SELECT key, count(*) AS words,
       count(*) FILTER (WHERE word = 'äh') AS aeh,
       round((count(*) FILTER (WHERE word = 'äh')::double / count(*)) / any_value(sc.r_aeh), 1) AS ratio_aeh,
       count(*) FILTER (WHERE word = 'ähm') AS aehm,
       round((count(*) FILTER (WHERE word = 'ähm')::double / count(*)) / any_value(sc.r_aehm), 1) AS ratio_aehm
FROM t, sc GROUP BY key ORDER BY ratio_aeh DESC LIMIT 10;

-- the room creators whose bar on the slide is „äh“ or „ähm“ (smarterkram, T-Flow, Tristans Smartes Heim), within 2025+ ASR only
WITH t AS (SELECT tok.* FROM tok JOIN vv ON vv.id = tok.video_id WHERE tok.auto AND year(vv.pub_berlin) >= 2025),
sc AS (SELECT count(*) FILTER (WHERE word = 'äh')::double / count(*) AS r_aeh,
              count(*) FILTER (WHERE word = 'ähm')::double / count(*) AS r_aehm FROM t)
SELECT key, round((count(*) FILTER (WHERE word = 'äh')::double / count(*)) / any_value(sc.r_aeh), 1) AS ratio_aeh,
       round((count(*) FILTER (WHERE word = 'ähm')::double / count(*)) / any_value(sc.r_aehm), 1) AS ratio_aehm
FROM t, sc WHERE key IN ('smarterkram','t_flow','tristan') GROUP BY key ORDER BY key;
