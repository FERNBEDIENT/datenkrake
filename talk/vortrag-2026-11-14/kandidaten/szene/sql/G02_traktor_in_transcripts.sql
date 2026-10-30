-- Farm check: every "traktor" in the transcripts of the 39 kiosk channels, with context,
-- and a hand label per segment (read from the context column; see dead_ends.md).
-- Labels: real = an actual tractor; aktor = "Aktor/Schaltaktor" misheard by YouTube's
-- speech recognition; extraktor = the word "Extraktor"; unclear = garbled.
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

CREATE OR REPLACE TEMP TABLE hits AS
SELECT s.video_id, s.idx, vis.title AS channel, v.published_at::date AS pub
FROM transcript_segments s JOIN videos v ON v.id = s.video_id JOIN vis ON vis.id = v.channel_id
WHERE lower(s.text) LIKE '%traktor%';

CREATE OR REPLACE TEMP TABLE labels(video_id VARCHAR, idx BIGINT, label VARCHAR);
INSERT INTO labels VALUES
 ('ro0-W9Nl6sk', 238, 'unclear'),   -- "der traktor boating das ist eben ihres lockt"
 ('hKTDudR4NYM', 214, 'unclear'),   -- "des traktorfahrers valide oktober ein wasserzeichen"
 ('Q4_7KN8F1h4', 1060, 'aktor'),    -- "deine steckdosen sind alles nur schall traktoren" (Schaltaktoren)
 ('-rPKLQoFxlE', 2168, 'aktor'),    -- "313 stück von diesen zwölf traktoren und jeder schalter akteur ist so breit"
 ('8zwBDPyBuVI', 1142, 'unclear'),  -- "bekommt der theorie ex traktor an"
 ('UzBLyjkmsVc', 602, 'aktor'),     -- "verkabelung von heikki neuer traktor zur lichtquelle jalousie"
 ('UzBLyjkmsVc', 952, 'aktor'),     -- "zwei traktoren werden doch hier dazu kommen"
 ('UzBLyjkmsVc', 536, 'aktor'),     -- "den akteuren für marken schalter und den ipod traktoren"
 ('UzBLyjkmsVc', 807, 'unclear'),   -- "raspberry so 56 traktor den habe ich genommen"
 ('e8dIJCyGhg0', 184, 'unclear'),   -- "gehen hier auf bearbeitung traktor küche" (openHAB things)
 ('_dD0Bj2k2gU', 2614, 'unclear'),  -- "wenn der traktor steht wird das gerät getrackt"
 ('5cv3asuV45w', 904, 'unclear'),   -- "in der gegend rum traktors aus rein"
 ('Ll3MkfVR3Nc', 222, 'real'),      -- Spiel und Zeug: "80 PS ... um irgendwie ein Traktor zu überholen"
 ('eDVgbNCPrzY', 457, 'real'),      -- Techpool: "da fährt jemand Rasentraktor draußen lang"
 ('LZQ1J3loPe8', 92, 'real'),       -- Spiel und Zeug: "das Überholen eines Traktors auf einer Landstraße"
 ('BT4iI4SztO0', 3696, 'extraktor'),-- SmartHütte: "ich definiere einen Extraktor vom Typen Jason"
 ('NhyxYENNfxQ', 274, 'aktor');     -- verdrahtet: "die Funktion dieses Schaltraktors und dieser DT8 Schnittstelle"

-- 1. every hit with context and label
SELECT h.pub, h.channel, h.video_id, h.idx, l.label,
       (SELECT string_agg(x.text, ' ' ORDER BY x.idx) FROM transcript_segments x
         WHERE x.video_id = h.video_id AND x.idx BETWEEN h.idx - 1 AND h.idx + 1) AS context
FROM hits h LEFT JOIN labels l USING (video_id, idx) ORDER BY h.pub;

-- 2. counts per label (an unlabelled row would show up as NULL: the list is complete)
SELECT coalesce(l.label, 'NOT LABELLED') AS label, count(*) AS segments, count(DISTINCT h.video_id) AS videos,
       string_agg(DISTINCT h.channel, ', ') AS channels
FROM hits h LEFT JOIN labels l USING (video_id, idx) GROUP BY 1 ORDER BY 2 DESC;

-- 3. for scale: the words in all transcripts of the 39 channels (whitespace tokens)
SELECT sum(len(string_split(trim(s.text), ' '))) AS words
FROM transcript_segments s JOIN videos v ON v.id = s.video_id JOIN vis ON vis.id = v.channel_id;
