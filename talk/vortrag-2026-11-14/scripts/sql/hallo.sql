-- method: Erstes Wort der Transkript-Auswertung (analysis_video.opener, kleingeschrieben, „musik“ = die Untertitel-Markierung [Musik]); lange Videos der 39 Kanäle, Premieren mitgezählt, Livestreams über einer Stunde nicht. Je Kanal (ab 20 Videos) das häufigste erste Wort und die häufigste Eröffnung aus drei Wörtern. haus:automation: Anteil der Videos ab 300 Wörtern, die mit „hallo und herzlich willkommen“ beginnen ([Musik] und ähnliche Markierungen übersprungen), je Jahr.
CREATE TEMP TABLE _o AS
SELECT v.key, year(v.pub_local) AS year, (a.data->>'tokenCount')::INTEGER AS tokens,
       string_split(trim(a.data->>'opener'), ' ') AS w
FROM analysis_video a JOIN v ON v.id = a.video_id
WHERE NOT v.short AND NOT (v.live AND coalesce(v.duration_s, 0) >= 3600)
  AND coalesce(trim(a.data->>'opener'), '') <> '';
-- @rows scene
SELECT CASE WHEN w[1] = 'herzlich' AND w[2] = 'willkommen' THEN 'herzlich willkommen' ELSE w[1] END AS first_word,
       count(*) AS videos, count(*) / (SELECT count(*) FROM _o) AS share
FROM _o GROUP BY 1 ORDER BY videos DESC, first_word LIMIT 12;
-- @rows
WITH c AS (SELECT key, count(*) AS videos FROM _o GROUP BY 1 HAVING count(*) >= 20),
fw AS (SELECT key, w[1] AS word, count(*) AS n FROM _o GROUP BY 1, 2),
f3 AS (SELECT key, array_to_string(w[1:3], ' ') AS phrase, count(*) AS n FROM _o GROUP BY 1, 2)
SELECT c.key AS ch, c.videos,
       (SELECT first(word ORDER BY n DESC, word) FROM fw WHERE fw.key = c.key) AS first_word,
       (SELECT max(n) FROM fw WHERE fw.key = c.key) / c.videos AS first_word_share,
       (SELECT first(phrase ORDER BY n DESC, phrase) FROM f3 WHERE f3.key = c.key) AS opening,
       (SELECT max(n) FROM f3 WHERE f3.key = c.key) / c.videos AS opening_share
FROM c ORDER BY first_word_share DESC, ch;
-- @series haus_automation
WITH o AS (
  SELECT year, list_filter(w, x -> x NOT IN ('musik', 'applaus', 'gelächter', '')) AS w
  FROM _o WHERE key = 'haus_automation' AND tokens >= 300
)
SELECT year, count(*) AS videos,
       count(*) FILTER (WHERE array_to_string(w[1:4], ' ') = 'hallo und herzlich willkommen') AS with_greeting
FROM o WHERE year >= 2017 GROUP BY 1 ORDER BY 1;
-- @values
SELECT count(*) AS n FROM _o;
