-- method: Zwölf Füllwörter (ja, so, mal, also, eben, halt, ähm, äh, quasi, wirklich, eigentlich, irgendwie) in allen Transkripten der 39 Kanäle (meist automatische Untertitel): Rate je 1.000 Wörter des Kanals geteilt durch die Rate aller 39 Kanäle; je Kanal das Wort mit dem höchsten Verhältnis bei mindestens 50 Nennungen. Dazu „letztendlich“ und „letztlich“: Anteil des Kanals, der sie am häufigsten sagt.
-- needs: words
CREATE TEMP TABLE _f AS SELECT unnest(['ja','so','mal','also','eben','halt','ähm','äh','quasi','wirklich','eigentlich','irgendwie']) AS word;
CREATE TEMP TABLE _cw AS SELECT key, count(*) AS words FROM words GROUP BY 1;
CREATE TEMP TABLE _cf AS
SELECT w.key, w.w AS word, count(*) AS n FROM words w WHERE w.w IN (SELECT word FROM _f) GROUP BY 1, 2;
CREATE TEMP TABLE _scene AS
SELECT word, sum(n) * 1000.0 / (SELECT sum(words) FROM _cw) AS rate FROM _cf GROUP BY 1;
CREATE TEMP TABLE _r AS
SELECT f.key, f.word, f.n, f.n * 1000.0 / c.words AS rate, (f.n * 1000.0 / c.words) / s.rate AS ratio
FROM _cf f JOIN _cw c USING (key) JOIN _scene s USING (word);
-- @rows
SELECT c.key AS ch, c.words,
       t.word, t.n AS count, t.rate AS rate_per_1000, t.ratio,
       (SELECT sum(n) FROM _cf WHERE key = c.key) * 1000.0 / c.words AS filler_rate_per_1000,
       (SELECT first(word ORDER BY n DESC, word) FROM _cf WHERE key = c.key) AS most_said_word,
       (SELECT max(n) FROM _cf WHERE key = c.key) AS most_said_count
FROM _cw c
LEFT JOIN (SELECT key, first(word ORDER BY ratio DESC, word) AS word, first(n ORDER BY ratio DESC, word) AS n,
                  first(rate ORDER BY ratio DESC, word) AS rate, max(ratio) AS ratio
           FROM _r WHERE n >= 50 GROUP BY 1) t USING (key)
ORDER BY t.ratio DESC NULLS LAST, ch;
-- @rows all
SELECT key AS ch, word, n AS count, rate AS rate_per_1000, ratio FROM _r WHERE n >= 50 ORDER BY key, ratio DESC, word;
-- @rows scene
SELECT word, rate AS rate_per_1000 FROM _scene ORDER BY rate DESC, word;
-- @rows owners
WITH o AS (SELECT key, w AS word, count(*) AS n FROM words WHERE w IN ('letztendlich', 'letztlich') GROUP BY 1, 2)
SELECT word, first(key ORDER BY n DESC, key) AS ch, max(n) AS count, sum(n) AS total, max(n) / sum(n) AS share,
       (SELECT words FROM _cw WHERE key = first(o.key ORDER BY o.n DESC, o.key)) / (SELECT sum(words) FROM _cw) AS share_of_all_words
FROM o GROUP BY 1 ORDER BY 1;
-- @values
SELECT (SELECT sum(words) FROM _cw) AS n,
       (SELECT key FROM _r WHERE n >= 50 ORDER BY ratio DESC, key, word LIMIT 1) AS record_ch,
       (SELECT word FROM _r WHERE n >= 50 ORDER BY ratio DESC, key, word LIMIT 1) AS record_word,
       (SELECT ratio FROM _r WHERE n >= 50 ORDER BY ratio DESC, key, word LIMIT 1) AS record_ratio,
       (SELECT key FROM _cf GROUP BY key ORDER BY sum(n) DESC, key LIMIT 1) AS most_fillers_absolute_ch,
       (SELECT c.key FROM _cw c JOIN (SELECT key, sum(n) AS n FROM _cf GROUP BY 1) f USING (key) ORDER BY f.n * 1.0 / c.words DESC, c.key LIMIT 1) AS highest_rate_ch,
       (SELECT sum(n) FROM _cf) * 1000.0 / (SELECT sum(words) FROM _cw) AS scene_filler_rate_per_1000;
