-- 22 besitzer: words that belong to one channel (cards „offenbar“ 508 von 530 Spiel und Zeug, „Däumchen“ 287 von 293 smartrev, „YAML“ 0 von 1.246 Spiel und Zeug, room top smarterkram)
-- quiet
CREATE OR REPLACE TEMP TABLE bt AS
SELECT vv.key, s.video_id, w.word
FROM transcript_segments s
JOIN vv ON vv.id = s.video_id,
     unnest(regexp_extract_all(lower(s.text), '[a-zäöüß]+')) AS w(word);

-- totals and the owner of each word (all 39 channels, FERNBEDIENT included in the totals)
WITH c AS (
  SELECT key,
         count(*) FILTER (WHERE word = 'offenbar') AS offenbar,
         count(*) FILTER (WHERE word = 'däumchen') AS daeumchen,
         count(*) FILTER (WHERE word IN ('yaml','yml','jammel','yammel','jamel','yamel','yumel','yummel','yamle','jaml')) AS yaml,
         count(*) AS words
  FROM bt GROUP BY key
)
SELECT sum(offenbar) AS offenbar_total, arg_max(key, offenbar) AS offenbar_owner, max(offenbar) AS offenbar_owner_n,
       sum(daeumchen) AS daeumchen_total, arg_max(key, daeumchen) AS daeumchen_owner, max(daeumchen) AS daeumchen_owner_n,
       sum(yaml) AS yaml_total,
       max(yaml) FILTER (WHERE key = 'spiel_und_zeug') AS yaml_spiel_und_zeug
FROM c;

-- YAML per 100.000 words, channels with at least 100.000 words; the room creators by default are marked
WITH c AS (
  SELECT key, count(*) FILTER (WHERE word IN ('yaml','yml','jammel','yammel','jamel','yamel','yumel','yummel','yamle','jaml')) AS yaml,
         count(*) AS words
  FROM bt GROUP BY key
)
SELECT key, yaml, words, round(100000.0 * yaml / words, 1) AS yaml_per_100k,
       key IN ('alex_kly','flotomation','haus_automation','jan_poertner','richard_polzer','simon42','smart_home_more','smarterkram',
               'smarthome_yourself','smartrev','smartzeug','spiel_und_zeug','t_flow','tristan','verdrahtet') AS in_room
FROM c WHERE words >= 100000 ORDER BY yaml_per_100k DESC LIMIT 12;

-- the spellings that were counted
SELECT word, count(*) AS uses FROM bt
WHERE word IN ('yaml','yml','jammel','yammel','jamel','yamel','yumel','yummel','yamle','jaml')
GROUP BY word ORDER BY uses DESC;

-- „offenbar“: in how many Spiel und Zeug videos (one catchphrase in many videos, or one video?)
SELECT count(DISTINCT video_id) AS videos_with_offenbar, count(*) AS uses FROM bt WHERE key = 'spiel_und_zeug' AND word = 'offenbar';
