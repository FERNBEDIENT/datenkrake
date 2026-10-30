-- run: .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/produkte/sql/02_einzelgeraet.sql --limit 80
-- method: Einzelgerät = ein bestimmtes Modell (keine Marke, keine Produktfamilie wie "Raspberry Pi" oder
-- "FRITZ!Box"). Kandidaten kamen aus zwei Suchen über alle Titel: Modellnummern-Tokens (Buchstaben + Ziffern)
-- und Wortpaare, die in mindestens 8 Kanälen vorkommen (sql/90_suche_modelle.sql). Gezählt wird ein Kanal,
-- wenn das Modell in einer Titelversion steht (video_titles plus aktueller Titel). Sonderzeichen werden zu
-- Leerzeichen, Groß/klein egal. Nachfolger und Geschwister mit eigenem Namen zählen nicht mit
-- (DXP4800 GT/Pro, Lock Ultra Max, U200 Lite). subject_check: von Hand, siehe CANDIDATES.md.
CREATE TEMP TABLE _t AS
SELECT DISTINCT v.id, v.key, v.short, v.published_at, v.title AS current_title,
       ' ' || regexp_replace(lower(nfc_normalize(t.title)), '[^a-z0-9äöüß]+', ' ', 'g') || ' ' AS t
FROM v JOIN (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) t ON t.video_id = v.id;
CREATE TEMP TABLE _present AS
SELECT j.key, (j.value->>'unsure')::BOOLEAN AS unsure
FROM read_text('talk/vortrag-2026-11-14/deck/data/anwesend.json') r, json_each(r.content::JSON->'channels') j
WHERE (j.value->>'present')::BOOLEAN AND j.key <> 'fernbedient';
CREATE TEMP TABLE _m(model VARCHAR, re VARCHAR, not_re VARCHAR);
INSERT INTO _m VALUES
 ('UGREEN NASync DXP4800 Plus', ' dxp ?4800 ?plus ', NULL),
 ('Aqara FP2', ' fp ?2 ', NULL),
 ('SwitchBot Lock Ultra', ' lock ultra ', ' nuki | max '),
 ('Shelly Wall Display', ' wall ?display ', NULL),
 ('Reolink Altas PT Ultra', ' altas ', NULL),
 ('Nuki Keypad 2', ' keypad 2 ', NULL),
 ('Aqara U200 (ohne Lite)', ' u ?200 ', ' lite '),
 ('Aqara FP300', ' fp ?300 ', NULL),
 ('Aqara FP400', ' fp ?400 ', NULL),
 ('SwitchBot Keypad Vision', ' keypad vision ', NULL),
 ('Home Assistant Green', ' home ?assistant green | ha green ', NULL),
 ('Home Assistant Voice PE', ' voice pe | voice preview | assistant voice | homeassistant voice ', ' diy | android '),
 ('SMLIGHT SLZB-06', ' slzb ?06', NULL),
 ('Apple HomePod mini', ' homepod mini ', NULL),
 ('SwitchBot K10+', ' k10 ', NULL),
 ('Reolink Argus 4 Pro', ' argus ?4 ', NULL),
 ('Shelly Pro 3EM', ' pro ?3 ?em', NULL),
 ('Zendure SolarFlow 800', ' solarflow ?800 ', NULL),
 ('Home Assistant ZBT-2', ' zbt ?2 ', NULL),
 ('IKEA BILRESA', ' bilresa ', NULL);
-- @rows reach per model
SELECT m.model, count(DISTINCT t.key) AS chans, count(DISTINCT t.key) FILTER (WHERE NOT t.short) AS chans_long,
       count(DISTINCT t.id) AS videos, min(t.published_at)::DATE AS first_day, max(t.published_at)::DATE AS last_day,
       count(DISTINCT t.key) FILTER (WHERE p.key IS NOT NULL) AS present,
       count(DISTINCT t.key) FILTER (WHERE p.key IS NOT NULL AND NOT p.unsure) AS present_sure
FROM _m m JOIN _t t ON regexp_matches(t.t, m.re) AND (m.not_re IS NULL OR NOT regexp_matches(t.t, m.not_re))
LEFT JOIN _present p ON p.key = t.key
GROUP BY 1 ORDER BY chans DESC, videos DESC;
-- @rows the two leaders, every video (current title)
SELECT m.model, t.key, (p.key IS NOT NULL) AS present, t.short, strftime(berlin(t.published_at), '%Y-%m-%d %H:%M') AS published_local, any_value(t.current_title) AS title
FROM _m m JOIN _t t ON regexp_matches(t.t, m.re) AND (m.not_re IS NULL OR NOT regexp_matches(t.t, m.not_re))
LEFT JOIN _present p ON p.key = t.key
WHERE m.model IN ('UGREEN NASync DXP4800 Plus', 'Aqara FP2', 'SwitchBot Lock Ultra')
GROUP BY m.model, t.key, p.key, t.short, t.published_at, t.id ORDER BY m.model, t.published_at;
-- @rows UGREEN NAS of any model vs Synology (brand level, for the note)
SELECT 'UGREEN NAS (jedes Modell)' AS what, count(DISTINCT key) AS chans, count(DISTINCT id) AS videos FROM _t
WHERE regexp_matches(t, ' ugreen ') AND regexp_matches(t, ' nas| dxp| nasync| dh ?[0-9]')
UNION ALL
SELECT 'Synology', count(DISTINCT key), count(DISTINCT id) FROM _t WHERE regexp_matches(t, ' synology ');
