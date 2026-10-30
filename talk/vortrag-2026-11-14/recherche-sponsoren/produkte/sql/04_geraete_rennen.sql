-- run: .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/produkte/sql/04_geraete_rennen.sql --limit 80
-- method: Wer hatte ein Gerät zuerst im Titel? Gleiche Geräteliste wie 02_einzelgeraet.sql (alle Modelle, die in
-- mindestens 5 der 39 Kanäle im Titel stehen), dazu einige Starts mit Sperrfrist. Zeitpunkt = published_at
-- des Videos, aktueller Titel (frühere Titelversionen zählen hier nicht, damit der Zeitpunkt zum Titel passt).
-- "first" über alle Formate, "first_long" nur lange Videos. Gerüchte- und News-Titel zählen mit; in der
-- Liste unten steht der erste Titel, damit man sieht, ob es ein Test oder eine Nachricht war.
CREATE TEMP TABLE _t AS
SELECT v.id, v.key, v.short, v.published_at, v.title,
       ' ' || regexp_replace(lower(nfc_normalize(v.title)), '[^a-z0-9äöüß]+', ' ', 'g') || ' ' AS t
FROM v;
CREATE TEMP TABLE _m(model VARCHAR, re VARCHAR, not_re VARCHAR);
INSERT INTO _m VALUES
 ('UGREEN DXP4800 Plus', ' dxp ?4800 ?plus ', NULL),
 ('Aqara FP2', ' fp ?2 ', NULL),
 ('SwitchBot Lock Ultra', ' lock ultra ', ' nuki | max '),
 ('Shelly Wall Display', ' wall ?display ', NULL),
 ('Reolink Altas PT Ultra', ' altas ', NULL),
 ('Aqara U200', ' u ?200 ', ' lite '),
 ('Aqara U200 Lite', ' u ?200 lite ', NULL),
 ('Aqara FP300', ' fp ?300 ', NULL),
 ('Aqara FP400', ' fp ?400 ', NULL),
 ('SwitchBot Keypad Vision', ' keypad vision ', NULL),
 ('Home Assistant Green', ' home ?assistant green | ha green ', NULL),
 ('Home Assistant Voice PE', ' voice pe | voice preview | assistant voice | homeassistant voice ', ' diy | android '),
 ('SMLIGHT SLZB-06', ' slzb ?06', NULL),
 ('SwitchBot K10+', ' k10 ', NULL),
 ('Reolink Argus 4 Pro', ' argus ?4 ', NULL),
 ('Zendure SolarFlow 800', ' solarflow ?800 ', NULL),
 ('Home Assistant ZBT-2', ' zbt ?2 ', NULL),
 ('IKEA BILRESA', ' bilresa ', NULL),
 ('Nuki Keypad 2 NFC', ' nuki .*nfc | nfc .*nuki ', NULL),
 ('Philips Hue Bridge Pro', ' hue bridge pro ', NULL),
 ('Aqara Panel Hub S1 Plus', ' aqara .*s1 | panel hub ', NULL),
 ('EcoFlow STREAM', ' ecoflow stream ', NULL),
 ('Dreame X50 Ultra', ' dreame x50 ', NULL);
CREATE TEMP TABLE _r AS
SELECT m.model, t.key, t.short, t.published_at, t.title,
       row_number() OVER (PARTITION BY m.model ORDER BY t.published_at, t.id) AS rn,
       count(DISTINCT t.key) OVER (PARTITION BY m.model) AS chans
FROM _m m JOIN _t t ON regexp_matches(t.t, m.re) AND (m.not_re IS NULL OR NOT regexp_matches(t.t, m.not_re));
-- @rows per model: first and second channel (different channels), gap
WITH fc AS (SELECT model, key, min(published_at) AS t, any_value(chans) AS chans FROM _r GROUP BY 1, 2),
q AS (SELECT *, row_number() OVER (PARTITION BY model ORDER BY t, key) AS r FROM fc)
SELECT a.model, a.chans, a.key AS first_ch, strftime(berlin(a.t), '%Y-%m-%d %H:%M:%S') AS first_berlin,
       b.key AS second_ch, strftime(berlin(b.t), '%Y-%m-%d %H:%M:%S') AS second_berlin,
       round(date_diff('second', a.t, b.t) / 3600.0, 2) AS gap_hours,
       (SELECT title FROM _r WHERE _r.model = a.model AND _r.rn = 1) AS first_title
FROM q a JOIN q b ON a.model = b.model AND a.r = 1 AND b.r = 2 ORDER BY a.chans DESC, a.model;
-- @rows wins per channel (first in title, any format), over these models
WITH fc AS (SELECT model, key, min(published_at) AS t FROM _r GROUP BY 1, 2),
w AS (SELECT model, arg_min(key, t) AS key FROM fc GROUP BY 1)
SELECT key, count(*) AS wins, list(model ORDER BY model) AS models FROM w GROUP BY 1 ORDER BY wins DESC, key;
-- @rows Aqara FP400 timeline (CES preview, IFA, launch day)
SELECT key, short, strftime(berlin(published_at), '%Y-%m-%d %H:%M:%S') AS berlin, title FROM _r WHERE model = 'Aqara FP400' ORDER BY published_at;
-- @rows Aqara U200 Lite launch day
SELECT key, short, strftime(berlin(published_at), '%Y-%m-%d %H:%M:%S') AS berlin, title FROM _r WHERE model = 'Aqara U200 Lite' ORDER BY published_at;
