-- method: Zwölf Füllwörter (ja, so, mal, also, eben, halt, ähm, äh, quasi, wirklich, eigentlich, irgendwie) in allen Transkripten der 39 Kanäle (meist automatische Untertitel): Rate je 1.000 Wörter des Kanals geteilt durch die Rate aller 39 Kanäle; je Kanal das Wort mit dem höchsten Verhältnis bei mindestens 50 Nennungen. Weil YouTubes Untertitel für Uploads ab 2025 „äh“ und „ähm“ viel öfter ausschreiben, gibt es dieselbe Rechnung getrennt für Uploads bis 2024 und ab 2025 (by_regime); robust = das Wort im Zeitraum, in dem der Kanal mehr Wörter hat, holds_both = es ist auch im anderen Zeitraum vorn. Dazu „letztendlich“ und „letztlich“: Anteil des Kanals, der sie am häufigsten sagt.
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
-- Caption regimes: YouTube's automatic captions write "äh" and "ähm" much more often for uploads from 2025 on, so the
-- ratios are also computed inside each regime (uploads up to 2024, uploads from 2025). A channel's robust signature is
-- its top word in the regime where it has more words; holds_both = the same word is also its top word in the other regime.
CREATE TEMP TABLE _cwr AS
SELECT key, CASE WHEN year < 2025 THEN 'bis_2024' ELSE 'ab_2025' END AS regime, count(*) AS words FROM words GROUP BY 1, 2;
CREATE TEMP TABLE _cfr AS
SELECT key, CASE WHEN year < 2025 THEN 'bis_2024' ELSE 'ab_2025' END AS regime, w AS word, count(*) AS n
FROM words WHERE w IN (SELECT word FROM _f) GROUP BY 1, 2, 3;
CREATE TEMP TABLE _rr AS
SELECT f.key, f.regime, f.word, f.n, f.n * 1000.0 / c.words AS rate,
       (f.n * 1000.0 / c.words) / (sum(f.n) OVER (PARTITION BY f.regime, f.word) * 1000.0
                                   / (SELECT sum(words) FROM _cwr c2 WHERE c2.regime = f.regime)) AS ratio
FROM _cfr f JOIN _cwr c USING (key, regime);
CREATE TEMP TABLE _top_r AS
SELECT key, regime, first(word ORDER BY ratio DESC, word) AS word, max(ratio) AS ratio,
       first(n ORDER BY ratio DESC, word) AS n
FROM _rr WHERE n >= 50 GROUP BY 1, 2;
-- @rows by_regime
SELECT t.key AS ch, t.regime, c.words, t.word, t.ratio, t.n AS count
FROM _top_r t JOIN _cwr c USING (key, regime) ORDER BY ch, regime;
-- @rows robust
WITH main AS (SELECT key, first(regime ORDER BY words DESC, regime) AS regime, max(words) AS words FROM _cwr GROUP BY 1)
SELECT m.key AS ch, m.regime AS main_regime, m.words AS main_words, t.word, t.ratio, t.n AS count,
       o.ratio AS ratio_other_regime,
       coalesce((SELECT word FROM _top_r x WHERE x.key = m.key AND x.regime <> m.regime) = t.word, false) AS holds_both
FROM main m JOIN _top_r t ON t.key = m.key AND t.regime = m.regime
LEFT JOIN _rr o ON o.key = m.key AND o.regime <> m.regime AND o.word = t.word AND o.n >= 50
ORDER BY t.ratio DESC, ch;
-- @values robust_record
WITH main AS (SELECT key, first(regime ORDER BY words DESC, regime) AS regime FROM _cwr GROUP BY 1)
SELECT t.key AS ch, t.regime, t.word, t.ratio, t.n AS count,
       (SELECT sum(n) * 1000.0 / (SELECT sum(words) FROM _cwr WHERE regime = 'ab_2025') FROM _cfr WHERE regime = 'ab_2025' AND word IN ('äh', 'ähm')) AS aeh_rate_from_2025,
       (SELECT sum(n) * 1000.0 / (SELECT sum(words) FROM _cwr WHERE regime = 'bis_2024') FROM _cfr WHERE regime = 'bis_2024' AND word IN ('äh', 'ähm')) AS aeh_rate_to_2024
FROM main m JOIN _top_r t ON t.key = m.key AND t.regime = m.regime
ORDER BY t.ratio DESC, t.key LIMIT 1;
-- @values
SELECT 50 AS min_count, 2025 AS regime_split_year;
