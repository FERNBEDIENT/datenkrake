-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/90_lautaehnliche_suche.sql --limit 1 --csv sim.csv
-- Exploration for 02: transcript words with jaro_winkler_similarity >= 0.85 to a brand name, in videos whose description names the brand. Raw list, lots of noise (andere/Anker, schnell/Shelly, home/Homey); the hand-picked spellings are in 02_marken_verhoerer.sql.
CREATE TEMP TABLE _b AS SELECT unnest(['sevdesk','voltus','withings','eufy','dreame','torras','rhinoshield','internxt','aqara','switchbot','ugreen','govee','reolink','nuki','hellofresh','ecoflow','anker','roborock','ecovacs','tado','homematic','shelly','sonoff','tapo','netatmo','zendure','bluetti','jackery','xiaomi','yale','flexispot','blinkist','soundcore','setapp','nordvpn','incogni','emma','saal','remindme','dreo','arlo','ezviz','imou','synology','homey','smlight','tibber','ostrom','octopus','marstek','growatt','hoymiles','eve','meross','tuya','zigbee','ikea','philips','bosch','loxone','gardena','kärcher','narwal','mova','dyson','ring','blink','wyze','lumi','linkind','nanoleaf','lifx','wiz','hue','abus','ajax','somfy','velux','rademacher','homeway','ubiquiti','unifi','fritz','avm','tplink','eqiva','senic','bticino','gira','jung','busch','legrand','apc','sma','fronius','huawei','victron','victronenergy','tesla','wallbox','easee','go-e','zappi','myenergi','evcc','kostal','solaredge','enphase','jinko','trina','longi','growatt']) AS b;
CREATE TEMP TABLE _vd AS SELECT DISTINCT d.video_id, b.b FROM video_descriptions d JOIN v ON v.id = d.video_id, _b b WHERE strpos(lower(d.description), b.b) > 0;
SELECT b, count(*) videos FROM _vd GROUP BY 1 ORDER BY 2 DESC LIMIT 20;
CREATE TEMP TABLE _tok AS
SELECT s.video_id, s.idx, unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) AS w
FROM transcript_segments s WHERE s.video_id IN (SELECT video_id FROM _vd);
SELECT count(*) FROM _tok;
CREATE TEMP TABLE _tw AS SELECT video_id, w, count(*) n FROM _tok WHERE w <> '' GROUP BY 1,2;
CREATE TEMP TABLE _sim AS SELECT vd.b, t.w, sum(t.n) n, count(DISTINCT t.video_id) videos, max(jaro_winkler_similarity(t.w, vd.b)) jw
FROM _vd vd JOIN _tw t ON t.video_id = vd.video_id
WHERE length(vd.b) >= 5 AND t.w <> vd.b AND jaro_winkler_similarity(t.w, vd.b) >= 0.85 AND length(t.w) >= 4
GROUP BY 1,2;
SELECT b, w, n, videos, round(jw,3) jw FROM _sim ORDER BY b, n DESC;
