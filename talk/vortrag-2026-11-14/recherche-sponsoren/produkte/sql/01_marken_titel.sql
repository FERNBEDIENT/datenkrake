-- run: .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/produkte/sql/01_marken_titel.sql --limit 80
-- method: Marke im Titel = Markenname als Wort in einer Titelversion (video_titles plus aktueller Titel),
-- klein geschrieben, Sonderzeichen zu Leerzeichen. Nur der Markenname, keine Produktlinien (also kein
-- "Tradfri" für IKEA, kein "Echo" für Amazon), damit jede Marke gleich behandelt wird. Plattformen und
-- Standards (Home Assistant, Matter, Zigbee) stehen zum Vergleich mit drin, sind aber keine Hersteller.
-- Shorts eingeschlossen; chans_long zählt nur lange Videos. present = Kanäle aus deck/data/anwesend.json
-- (Stand 30.10., ohne FERNBEDIENT), present_sure ohne die als unsicher markierten.
CREATE TEMP TABLE _t AS
SELECT DISTINCT v.id, v.key, v.short, v.published_at,
       ' ' || regexp_replace(lower(nfc_normalize(t.title)), '[^a-z0-9äöüß]+', ' ', 'g') || ' ' AS t
FROM v JOIN (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) t ON t.video_id = v.id;
CREATE TEMP TABLE _present AS
SELECT j.key, (j.value->>'unsure')::BOOLEAN AS unsure
FROM read_text('talk/vortrag-2026-11-14/deck/data/anwesend.json') r, json_each(r.content::JSON->'channels') j
WHERE (j.value->>'present')::BOOLEAN AND j.key <> 'fernbedient';
CREATE TEMP TABLE _b(brand VARCHAR, kind VARCHAR, re VARCHAR);
INSERT INTO _b VALUES
 ('Home Assistant','Plattform',' home ?assistant '),('Matter','Standard',' matter '),('Zigbee','Standard',' zigbee'),
 ('Shelly','Hersteller',' shelly'),('Aqara','Hersteller',' aqara '),('IKEA','Hersteller',' ikea '),('Google','Hersteller',' google '),
 ('Amazon','Hersteller',' amazon '),('Apple','Hersteller',' apple '),('SwitchBot','Hersteller',' switch ?bot '),('Anker','Hersteller',' anker '),
 ('Philips Hue','Hersteller',' hue | philips '),('Sonoff','Hersteller',' sonoff '),('Raspberry Pi','Hersteller',' raspberry '),
 ('Reolink','Hersteller',' reolink '),('AVM / Fritz','Hersteller',' avm | fritz'),('Roborock','Hersteller',' roborock '),('Ubiquiti / UniFi','Hersteller',' unifi | ubiquiti '),
 ('Govee','Hersteller',' govee '),('UGREEN','Hersteller',' ugreen '),('Nuki','Hersteller',' nuki '),('Tuya','Hersteller',' tuya '),('Synology','Hersteller',' synology '),
 ('Xiaomi','Hersteller',' xiaomi '),('EcoFlow','Hersteller',' ecoflow '),('Bosch','Hersteller',' bosch '),('Dreame','Hersteller',' dreame '),('Ecovacs','Hersteller',' ecovacs '),
 ('Homematic','Hersteller',' homematic'),('eufy','Hersteller',' eufy '),('Meross','Hersteller',' meross '),('Eve','Hersteller',' eve '),('Zendure','Hersteller',' zendure '),
 ('X-Sense','Hersteller',' x ?sense '),('Tibber','Hersteller',' tibber '),('Sonos','Hersteller',' sonos '),('Tado','Hersteller',' tado '),('Netatmo','Hersteller',' netatmo ');
-- @rows reach: channels with the brand in at least one title version
SELECT b.brand, b.kind, count(DISTINCT t.key) AS chans, count(DISTINCT t.key) FILTER (WHERE NOT t.short) AS chans_long,
       count(DISTINCT t.id) AS videos, min(t.published_at)::DATE AS first_day,
       count(DISTINCT t.key) FILTER (WHERE p.key IS NOT NULL) AS present,
       count(DISTINCT t.key) FILTER (WHERE p.key IS NOT NULL AND NOT p.unsure) AS present_sure
FROM _b b JOIN _t t ON regexp_matches(t.t, b.re) LEFT JOIN _present p ON p.key = t.key
GROUP BY 1, 2 ORDER BY chans DESC, videos DESC;
-- @rows shelly_missing: the 39 channels without Shelly in any title
SELECT ch.key, ch.title, (SELECT count(*) FROM v WHERE v.key = ch.key) AS videos
FROM ch WHERE ch.key NOT IN (SELECT key FROM _t WHERE regexp_matches(t, ' shelly')) ORDER BY videos DESC;
-- @rows shelly_per_channel
SELECT t.key, count(DISTINCT t.id) AS shelly_titles, min(t.published_at)::DATE AS first_day
FROM _t t WHERE regexp_matches(t.t, ' shelly') GROUP BY 1 ORDER BY shelly_titles DESC;
-- @values
SELECT (SELECT count(*) FROM ch) AS channels, (SELECT count(*) FROM _present) AS present_channels,
       (SELECT count(DISTINCT id) FROM _t) AS videos, (SELECT min(published_at)::DATE FROM _t) AS window_from,
       (SELECT max(published_at)::DATE FROM _t) AS window_to;
