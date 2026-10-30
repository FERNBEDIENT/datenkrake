-- run: .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/produkte/sql/03_nuki_rennen.sql --limit 80
-- method: Videos der 39 Kanäle mit "Nuki" im aktuellen Titel, Zeitpunkt = published_at auf die Sekunde
-- (UTC, dazu Berliner Zeit). Eine Nuki-Generation zählt als "gezeigt", wenn ihr Name im Titel steht.
-- Generationen und ihre Titelmuster (alle zusätzlich mit "nuki" im Titel):
--   Smart Lock 3.0 / 3.0 Pro   ' 3 0 '                       ab 2021-10-01
--   Smart Lock 4. Generation   ' 4 generation | 4 pro | lock 4 | 4 0 | matter '   ab 2023-10-01
--   Smart Lock Ultra           ' ultra '                     ab 2024-10-01
--   Smart Lock Pro 5 / Go      ' pro 5 | pro | go ' ohne ' 4 '  ab 2025-03-01 bis 2025-12-31
--   Keypad 2 NFC               ' nfc '                       ab 2025-08-01
-- Fremdvergleiche ("wie Nuki", "Nuki-Alternative") fallen durch die Muster nicht ganz raus; die Liste unten
-- zeigt jeden Treffer, die Ersten sind von Hand geprüft.
CREATE TEMP TABLE _n AS
SELECT v.id, v.key, v.short, v.published_at, v.title,
       ' ' || regexp_replace(lower(nfc_normalize(v.title)), '[^a-z0-9äöüß]+', ' ', 'g') || ' ' AS t
FROM v WHERE lower(v.title) LIKE '%nuki%';
CREATE TEMP TABLE _gen(gen VARCHAR, re VARCHAR, not_re VARCHAR, t_from TIMESTAMP, t_to TIMESTAMP);
INSERT INTO _gen VALUES
 ('Smart Lock 3.0 (Pro)', ' 3 0 ', NULL, '2021-10-01', '2026-12-31'),
 ('Smart Lock 4. Generation', ' 4 generation | 4 pro | lock 4 | 4 0 | matter ', NULL, '2023-10-01', '2026-12-31'),
 ('Smart Lock Ultra', ' ultra ', ' switchbot | max ', '2024-10-01', '2026-12-31'),
 ('Smart Lock Pro 5 / Go', ' pro 5 | pro | go ', ' 4 | vs ', '2025-03-01', '2025-12-31'),
 ('Keypad 2 NFC', ' nfc ', NULL, '2025-08-01', '2026-12-31');
CREATE TEMP TABLE _hit AS
SELECT g.gen, n.*, row_number() OVER (PARTITION BY g.gen ORDER BY n.published_at, n.id) AS rn,
       row_number() OVER (PARTITION BY g.gen ORDER BY n.short, n.published_at, n.id) AS rn_long_first
FROM _gen g JOIN _n n ON regexp_matches(n.t, g.re) AND (g.not_re IS NULL OR NOT regexp_matches(n.t, g.not_re))
 AND n.published_at >= g.t_from AND n.published_at < g.t_to;
-- @rows first three per generation (any format) and the first long video
SELECT gen, rn, key, short, strftime(published_at, '%Y-%m-%d %H:%M:%S') AS utc, strftime(berlin(published_at), '%Y-%m-%d %H:%M:%S') AS berlin, title
FROM _hit WHERE rn <= 3 OR (rn_long_first = 1 AND NOT short) ORDER BY gen, published_at;
-- @rows photo finish on the Keypad 2 NFC launch day (24.03.2026), seconds after the first upload
SELECT key, short, strftime(berlin(published_at), '%H:%M:%S') AS berlin, date_diff('second', min(published_at) OVER (), published_at) AS sec_after_first, title
FROM v WHERE lower(title) LIKE '%nuki%' AND berlin(published_at)::DATE = DATE '2026-03-24' ORDER BY published_at;
-- @rows first long video per generation: who
SELECT gen, key, strftime(berlin(published_at), '%Y-%m-%d %H:%M:%S') AS berlin, title
FROM (SELECT *, row_number() OVER (PARTITION BY gen ORDER BY published_at, id) AS r FROM _hit WHERE NOT short) WHERE r = 1 ORDER BY published_at;
-- @values
SELECT count(*) AS nuki_titles, count(DISTINCT key) AS channels, min(published_at)::DATE AS window_from, max(published_at)::DATE AS window_to FROM _n;
