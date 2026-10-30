-- method: Gesprochenes „KI“ (frei stehend oder als Wortteil mit Bindestrich wie „KI-Assistent“) oder „künstliche Intelligenz“ in den Transkripten der 39 Kanäle (meist automatische Untertitel), je Veröffentlichungsjahr: Wörter je Nennung und Nennungen je 100.000 Wörter. Nicht gezählt: „ki.ka“ und andere „ki.“ mit Buchstaben dahinter (KiKa, Kurz-Links) und die Stellen, an denen die Untertitel das englische „key“ als „ki“ schreiben (nach create, cloud, api, secret, public, private, access, network, security, transport, product, pairing, master, admin, Lizenz, Unterstrich und vor keypad, moon, value, id). Kanalvergleich 2024 gegen das laufende Jahr für Kanäle mit mindestens 20.000 Wörtern in beiden Jahren. ChatGPT erschien am 30.11.2022.
-- needs: words
CREATE TEMP TABLE _k AS
WITH s AS (
  SELECT v.key, year(v.pub_local) AS year,
         -- false hits removed before counting: ki.ka & co., and "key" misheard as "ki"
         regexp_replace(regexp_replace(regexp_replace(lower(s.text),
           '(^|[^a-zäöüß0-9])ki\.[a-z][a-z.]*', '\1 ', 'g'),
           '(create|cloud|transport|api|secret|public|private|access|network|security|lizenz|license|unterstrich|product|pairing|master|admin) ki([^a-zäöüß0-9]|$)', '\1 \2', 'g'),
           '(^|[^a-zäöüß0-9])ki (keypad|moon|value|id)([^a-zäöüß0-9]|$)', '\1 \2\3', 'g') AS t,
         len(regexp_extract_all(lower(s.text), '(^|[^a-zäöüß0-9])ki([^a-zäöüß0-9]|$)')) AS raw_hits
  FROM transcript_segments s JOIN v ON v.id = s.video_id
)
SELECT key, year,
       sum(len(regexp_extract_all(t, '(^|[^a-zäöüß0-9])ki([^a-zäöüß0-9]|$)')) + len(regexp_extract_all(t, 'künstliche[n]? intelligenz'))) AS ki,
       sum(raw_hits) - sum(len(regexp_extract_all(t, '(^|[^a-zäöüß0-9])ki([^a-zäöüß0-9]|$)'))) AS ki_false_hits
FROM s GROUP BY 1, 2;
CREATE TEMP TABLE _w AS SELECT key, year, count(*) AS words FROM words GROUP BY 1, 2;
-- @series
SELECT year, sum(w.words) AS words, sum(coalesce(k.ki, 0)) AS ki,
       sum(w.words) / nullif(sum(coalesce(k.ki, 0)), 0) AS words_per_ki,
       100000.0 * sum(coalesce(k.ki, 0)) / sum(w.words) AS ki_per_100k,
       sum(coalesce(k.ki_false_hits, 0)) AS false_hits_removed
FROM _w w LEFT JOIN _k k USING (key, year)
WHERE year >= 2019 GROUP BY 1 ORDER BY 1;
-- @rows
WITH y AS (SELECT max(year) AS cur FROM _w),
c AS (
  SELECT w.key,
         sum(w.words) FILTER (WHERE w.year = 2024) AS w24, sum(k.ki) FILTER (WHERE w.year = 2024) AS k24,
         sum(w.words) FILTER (WHERE w.year = (SELECT cur FROM y)) AS wcur, sum(k.ki) FILTER (WHERE w.year = (SELECT cur FROM y)) AS kcur
  FROM _w w LEFT JOIN _k k USING (key, year) GROUP BY 1)
SELECT key AS ch, 100000.0 * coalesce(k24, 0) / w24 AS ki_per_100k_2024,
       100000.0 * coalesce(kcur, 0) / wcur AS ki_per_100k_now
FROM c WHERE w24 >= 20000 AND wcur >= 20000 ORDER BY ki_per_100k_now DESC, ch;
-- @values
WITH c AS (
  SELECT w.key,
         sum(k.ki) FILTER (WHERE w.year = 2024) * 1.0 / sum(w.words) FILTER (WHERE w.year = 2024) AS r24,
         sum(k.ki) FILTER (WHERE w.year = (SELECT max(year) FROM _w)) * 1.0 / sum(w.words) FILTER (WHERE w.year = (SELECT max(year) FROM _w)) AS rcur,
         sum(w.words) FILTER (WHERE w.year = 2024) AS w24, sum(w.words) FILTER (WHERE w.year = (SELECT max(year) FROM _w)) AS wcur
  FROM _w w LEFT JOIN _k k USING (key, year) GROUP BY 1)
SELECT count(*) AS channels_compared, count(*) FILTER (WHERE coalesce(rcur, 0) > coalesce(r24, 0)) AS channels_up,
       (SELECT title FROM v WHERE key = 'simon42' AND title ILIKE '%chatgpt%' ORDER BY published_at LIMIT 1) AS simon42_title,
       (SELECT pub_local::DATE FROM v WHERE key = 'simon42' AND title ILIKE '%chatgpt%' ORDER BY published_at LIMIT 1) AS simon42_date,
       DATE '2022-11-30' AS chatgpt_release,
       date_diff('day', DATE '2022-11-30', (SELECT pub_local::DATE FROM v WHERE key = 'simon42' AND title ILIKE '%chatgpt%' ORDER BY published_at LIMIT 1)) AS simon42_days_after_chatgpt,
       (SELECT sum(words) FROM _w) AS n
FROM c WHERE w24 >= 20000 AND wcur >= 20000;
-- @values
SELECT 20000 AS min_words_per_year, 2024 AS compare_year, DATE '2022-11-30' AS chatgpt_release_date;
