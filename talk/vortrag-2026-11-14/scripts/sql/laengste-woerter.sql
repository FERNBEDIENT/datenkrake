-- method: Aus der Transkript-Auswertung je Video die zwölf längsten Wörter (analysis_video.longestWords, ab 12 Zeichen); je Kanal das längste ohne Bindestrich und ohne Ziffern, Schreibweise wie im automatischen Transkript (Hörfehler inklusive). Bei gleicher Länge alphabetisch.
CREATE TEMP TABLE _lw AS
SELECT v.key, a.video_id, u.w.word AS word, length(u.w.word) AS len
FROM analysis_video a JOIN v ON v.id = a.video_id,
     unnest(from_json(a.data->'longestWords', '[{"word":"VARCHAR","len":"INTEGER"}]')) AS u(w)
WHERE NOT regexp_matches(u.w.word, '[^a-zäöüß]');
-- @rows
SELECT key AS ch, arg_max(word, {l: len, w: -1}) AS word, max(len) AS len
FROM (SELECT key, word, len, row_number() OVER (PARTITION BY key ORDER BY len DESC, word) AS rn FROM _lw)
WHERE rn = 1 GROUP BY 1 ORDER BY len DESC, ch;
-- @values
SELECT (SELECT word FROM _lw ORDER BY len DESC, word LIMIT 1) AS record_word,
       (SELECT len FROM _lw ORDER BY len DESC, word LIMIT 1) AS record_len,
       (SELECT key FROM _lw ORDER BY len DESC, word LIMIT 1) AS record_ch,
       (SELECT count(DISTINCT video_id) FROM _lw) AS n;
