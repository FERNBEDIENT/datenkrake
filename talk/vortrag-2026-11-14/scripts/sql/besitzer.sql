-- method: Gesprochene Wörter aller Transkripte der 39 Kanäle (meist automatische Untertitel), je Kanal gezählt: „offenbar“, „Däumchen“ (dazu „Daumen“) und „YAML“ in allen Schreibweisen der automatischen Untertitel (yaml, yml, jammel, yammel, jamel, yamel, yumel, yummel, yamle, jaml; meist „Jammel“), je 100.000 Wörter des Kanals. Der Browser wählt den Besitzer unter den Anwesenden. Dazu weitere Wörter, die zur Hälfte oder mehr einem Kanal gehören.
-- needs: words
CREATE TEMP TABLE _y AS SELECT unnest(['yaml','yml','jammel','yammel','jamel','yamel','yumel','yummel','yamle','jaml']) AS w;
CREATE TEMP TABLE _c AS
SELECT key, count(*) AS words,
       count(*) FILTER (WHERE w = 'offenbar') AS offenbar,
       count(DISTINCT video_id) FILTER (WHERE w = 'offenbar') AS offenbar_videos,
       count(*) FILTER (WHERE w = 'däumchen') AS daeumchen,
       count(DISTINCT video_id) FILTER (WHERE w = 'däumchen') AS daeumchen_videos,
       count(*) FILTER (WHERE w = 'daumen') AS daumen,
       count(*) FILTER (WHERE w IN (SELECT w FROM _y)) AS yaml,
       count(DISTINCT video_id) FILTER (WHERE w IN (SELECT w FROM _y)) AS yaml_videos,
       count(DISTINCT video_id) AS videos
FROM words GROUP BY 1;
-- @rows
SELECT key AS ch, words, videos, offenbar, offenbar_videos, daeumchen, daeumchen_videos, daumen,
       yaml, yaml_videos, 100000.0 * yaml / words AS yaml_per_100k
FROM _c ORDER BY ch;
-- @rows yaml_spellings
SELECT w AS spelling, count(*) AS uses FROM words WHERE w IN (SELECT w FROM _y) GROUP BY 1 ORDER BY 2 DESC, 1;
-- @rows soft_owners
WITH o AS (SELECT w, key, count(*) AS n FROM words
           WHERE w IN ('letztendlich', 'letztlich', 'wesentlichen', 'schlussendlich', 'betrifft', 'zweifelsfall', 'definitiv', 'prinzipiell')
           GROUP BY 1, 2)
SELECT w AS word, first(key ORDER BY n DESC, key) AS ch, max(n) AS count, sum(n) AS total, max(n) / sum(n) AS share
FROM o GROUP BY 1 ORDER BY share DESC, word;
-- @values
SELECT sum(words) AS n, sum(offenbar) AS offenbar_total, sum(daeumchen) AS daeumchen_total, sum(daumen) AS daumen_total,
       sum(yaml) AS yaml_total,
       (SELECT key FROM _c ORDER BY offenbar DESC, key LIMIT 1) AS offenbar_owner,
       (SELECT key FROM _c ORDER BY daeumchen DESC, key LIMIT 1) AS daeumchen_owner,
       (SELECT key FROM _c WHERE words >= 100000 ORDER BY yaml * 1.0 / words DESC, key LIMIT 1) AS yaml_top_per_word_min100k_words,
       (SELECT count(*) FROM words WHERE w = 'jammel') AS yaml_as_jammel
FROM _c;
