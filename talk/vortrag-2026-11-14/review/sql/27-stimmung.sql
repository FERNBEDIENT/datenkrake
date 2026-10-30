-- Prüft stimmung (Fakt danke): Schlagwort-Treffer je Absicht über die 39 Kanäle, Dank je Enttäuschung, Kommentare je Korrektur, Creator-Anteil.
CREATE OR REPLACE TEMP VIEW intents AS
SELECT c.key,
       (a.data->>'totalComments')::BIGINT  AS total_comments,
       (a.data->>'creatorReplies')::BIGINT AS creator_replies,
       e.key AS intent, e.value::BIGINT AS hits
FROM vch c
JOIN analysis_comments_channel a ON a.channel_id = c.channel_id,
     json_each(a.data->'intentsTotal') e;

-- 1) Treffer je Absicht, Szene
SELECT intent, sum(hits) AS treffer, round(100.0 * sum(hits) / (SELECT sum((data->>'totalComments')::BIGINT)
       FROM analysis_comments_channel a JOIN vch c ON c.channel_id = a.channel_id), 2) AS je_100_kommentare
FROM intents GROUP BY intent ORDER BY treffer DESC;

-- 2) Kennzahlen der Folie
WITH t AS (
  SELECT sum(hits) FILTER (WHERE intent = 'gratitude') AS dank,
         sum(hits) FILTER (WHERE intent = 'disappointment') AS enttaeuschung,
         sum(hits) FILTER (WHERE intent = 'correction') AS korrektur
  FROM intents),
k AS (SELECT sum((data->>'totalComments')::BIGINT) AS kommentare
      FROM analysis_comments_channel a JOIN vch c ON c.channel_id = a.channel_id)
SELECT dank, enttaeuschung, korrektur, kommentare,
       round(dank / enttaeuschung, 3) AS dank_je_enttaeuschung,
       round(kommentare / korrektur, 1) AS kommentare_je_korrektur
FROM t, k;

-- 3) Wie stark hängt der Dank an den Creator-Antworten? Dank je 100 Kommentare gegen Creator-Anteil je Kanal (ab 1.000 Kommentaren)
WITH p AS (
  SELECT key, max(total_comments) AS n, max(creator_replies)::DOUBLE / max(total_comments) AS creator_anteil,
         100.0 * sum(hits) FILTER (WHERE intent = 'gratitude') / max(total_comments) AS dank_je_100,
         sum(hits) FILTER (WHERE intent = 'gratitude')::DOUBLE / nullif(sum(hits) FILTER (WHERE intent = 'disappointment'), 0) AS verhaeltnis
  FROM intents GROUP BY key)
SELECT count(*) AS kanaele, round(corr(creator_anteil, dank_je_100), 2) AS pearson,
       round(corr(rank_a, rank_d), 2) AS spearman
FROM (SELECT *, rank() OVER (ORDER BY creator_anteil) AS rank_a, rank() OVER (ORDER BY dank_je_100) AS rank_d FROM p WHERE n >= 1000);

-- 4) Verhältnis je Kanal: bei wie vielen Kanälen liegt Dank vor Enttäuschung, Spannweite
WITH p AS (
  SELECT key, sum(hits) FILTER (WHERE intent = 'gratitude')::DOUBLE / nullif(sum(hits) FILTER (WHERE intent = 'disappointment'), 0) AS verhaeltnis,
         max(total_comments) AS n
  FROM intents GROUP BY key)
SELECT count(*) FILTER (WHERE n >= 200) AS kanaele_ab_200, count(*) FILTER (WHERE n >= 200 AND verhaeltnis > 1) AS dank_vorn,
       round(min(verhaeltnis) FILTER (WHERE n >= 200), 2) AS min_v, round(median(verhaeltnis) FILTER (WHERE n >= 200), 2) AS median_v,
       round(max(verhaeltnis) FILTER (WHERE n >= 200), 2) AS max_v
FROM p;
