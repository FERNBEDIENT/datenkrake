-- method: Einzelgeräte im Titel: ein Kanal zählt, wenn das genaue Modell in irgendeiner Titelfassung eines seiner Videos steht (A/B-Titel und Shorts eingeschlossen, Groß- und Kleinschreibung und Sonderzeichen egal). Nur das genaue Modell: kein DXP4800 Pro oder GT, kein Lock Ultra Max, kein Nuki Smart Lock Ultra. Produktfamilien (Raspberry Pi, FRITZ!Box, ESP32) zählen nicht. Eine Suche über alle Wortfolgen mit Ziffer in den Titeln fand kein Einzelgerät bei mehr Kanälen.
-- Rules from recherche-sponsoren/produkte/sql/02_einzelgeraet.sql and verify-2/sql/k10_models.sql
-- (VERIFY-2.md, K10); "Shelly Plug S" is left out because " plug ?s " also matches "Plugs".
CREATE TEMP TABLE _t AS
SELECT DISTINCT v.id, v.key, v.short, v.published_at,
       ' ' || regexp_replace(lower(nfc_normalize(t.title)), '[^a-z0-9äöüß+]+', ' ', 'g') || ' ' AS t
FROM v JOIN (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) t ON t.video_id = v.id;
CREATE TEMP TABLE _m(device VARCHAR, maker VARCHAR, icon VARCHAR, re VARCHAR, not_re VARCHAR);
INSERT INTO _m VALUES
 ('DXP4800 Plus', 'UGREEN', 'nas', ' dxp ?4800 ?(plus|\+)', NULL),
 ('FP2', 'Aqara', 'motion-sensor', ' fp ?2 ', NULL),
 ('Lock Ultra', 'SwitchBot', 'lock-smart', ' lock ultra ', ' nuki | max '),
 ('Altas', 'Reolink', 'cctv', ' altas ', NULL),
 ('G5 Pro', 'Aqara', 'cctv', ' aqara (camera hub )?g5 | g5 pro ', NULL),
 ('Wall Display', 'Shelly', 'tablet', ' wall ?display', NULL),
 ('Voice PE', 'Home Assistant', 'microphone', ' voice (pe|preview) | assistant voice ', ' diy | android '),
 ('Keypad Vision', 'SwitchBot', 'dialpad', ' keypad vision ', NULL),
 ('Keypad 2 NFC', 'Nuki', 'dialpad', ' keypad 2 nfc ', NULL),
 ('Green', 'Home Assistant', 'home-assistant', ' (home ?assistant|ha) green ', NULL);
CREATE TEMP TABLE _hit AS
SELECT DISTINCT m.device, m.maker, m.icon, _t.key, _t.id, _t.short, _t.published_at
FROM _m m JOIN _t ON regexp_matches(_t.t, m.re) AND (m.not_re IS NULL OR NOT regexp_matches(_t.t, m.not_re));
-- @rows
-- one row per device: channels with the model in a title, the same without Shorts, videos, first and last upload
SELECT device, maker, icon, count(DISTINCT key) AS channels, count(DISTINCT key) FILTER (WHERE NOT short) AS channels_long,
       count(DISTINCT id) AS videos, min(published_at)::DATE AS first_day, max(published_at)::DATE AS last_day
FROM _hit GROUP BY 1, 2, 3 ORDER BY channels DESC, videos DESC, device;
-- @rows channels
-- which channel had which device (the deck counts the room from this)
SELECT device, key AS ch, count(DISTINCT id) AS videos, min(published_at)::DATE AS first_day
FROM _hit GROUP BY 1, 2 ORDER BY device, first_day, ch;
-- @values
SELECT (SELECT count(*) FROM _t) AS n,
       (SELECT min(published_at) FROM _t)::DATE AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to;
