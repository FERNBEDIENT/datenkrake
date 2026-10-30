-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k10_models.sql --limit 250
-- K10: (1) brand-led n-grams without digits on >= 9 channels (model names like "wall display");
-- (2) my own count for the named models and for likely rivals, over all title versions.
CREATE TEMP TABLE tt AS
SELECT DISTINCT v.id, v.key, v.short, v.pub_local,
       ' ' || regexp_replace(lower(nfc_normalize(t.title)), '[^a-z0-9äöüß+]+', ' ', 'g') || ' ' AS t,
       list_filter(string_split(regexp_replace(lower(nfc_normalize(t.title)), '[^a-z0-9äöüß+]+', ' ', 'g'), ' '), x -> x <> '') AS w
FROM v JOIN (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) t ON t.video_id = v.id;
CREATE TEMP TABLE ng AS
SELECT key, id, w[i] || ' ' || w[i+1] AS g, w[i] AS first FROM tt, range(1, len(w)) r(i)
UNION ALL SELECT key, id, w[i] || ' ' || w[i+1] || ' ' || w[i+2], w[i] FROM tt, range(1, len(w)-1) r(i);
SELECT g, count(DISTINCT key) chans, count(DISTINCT id) videos FROM ng
WHERE first IN ('aqara','shelly','switchbot','hue','philips','echo','amazon','apple','homepod','google','nest','nuki','tado','bosch','homematic','fritz','fritzbox','avm','ikea','sonoff','tapo','reolink','eufy','ring','eve','netatmo','homey','assistant','ugreen','synology','raspberry','roborock','dreame','ecovacs','ecoflow','anker','zendure','sonos','xiaomi','govee','nanoleaf','lidl','meross','smlight','tuya','unifi','tedee','yale','ezviz','dji','insta360','mova','narwal','gardena','tibber','loxone','gira','jung','mac','fire','sky','sonos','bambu','prusa','elegoo','beelink','geekom','intel','blink','arlo','abus','homeassistant','aqara''s','nabu')
GROUP BY 1 HAVING count(DISTINCT key) >= 9 ORDER BY chans DESC, videos DESC;
CREATE TEMP TABLE m(model VARCHAR, re VARCHAR, not_re VARCHAR);
INSERT INTO m VALUES
 ('UGREEN DXP4800 Plus', ' dxp ?4800 ?(plus|\+)', NULL),
 ('UGREEN DXP4800 any (Plus, Pro, GT, none)', ' dxp ?4800', NULL),
 ('Aqara FP2', ' fp ?2 ', NULL),
 ('Raspberry Pi 5', ' (raspberry )?pi ?5 ', ' pi ?500 '),
 ('Raspberry Pi 4', ' (raspberry )?pi ?4 ', NULL),
 ('FRITZ!Box 7590', ' 7590 ', NULL),
 ('FRITZ!Box 5690', ' 5690 ', NULL),
 ('Home Assistant Green', ' (home ?assistant|ha) green ', NULL),
 ('Home Assistant Yellow', ' (home ?assistant|ha) yellow ', NULL),
 ('Home Assistant Voice PE', ' voice (pe|preview) | assistant voice ', ' diy | android '),
 ('Home Assistant SkyConnect/ZBT-1', ' skyconnect | sky connect | zbt ?1 ', NULL),
 ('Home Assistant ZBT-2', ' zbt ?2 ', NULL),
 ('Shelly Wall Display', ' wall ?display', NULL),
 ('Shelly Pro 3EM', ' pro ?3 ?em', NULL),
 ('Shelly 3EM (no Pro)', ' 3 ?em', ' pro ?3 ?em'),
 ('Shelly Plus 1PM', ' plus ?1 ?pm ', NULL),
 ('Shelly Plug S', ' plug ?s ', NULL),
 ('Echo Dot', ' echo dot ', NULL),
 ('Echo Show (any)', ' echo show ', NULL),
 ('Hue Bridge (any)', ' hue bridge ', NULL),
 ('Homey Pro', ' homey pro ', NULL),
 ('HomePod mini', ' homepod mini ', NULL),
 ('SwitchBot Lock Ultra (no Max, no Nuki)', ' lock ultra ', ' nuki | max '),
 ('SwitchBot Hub 2', ' hub ?2 ', NULL),
 ('SwitchBot Keypad Vision', ' keypad vision ', NULL),
 ('Nuki Keypad 2', ' keypad 2 ', NULL),
 ('Reolink Altas', ' altas ', NULL),
 ('SLZB-06 (any)', ' slzb ?06', NULL),
 ('Sonoff ZBDongle', ' zbdongle| zigbee 3 0 usb dongle', NULL),
 ('ConBee', ' conbee', NULL),
 ('Aqara U200', ' u ?200 ', ' lite '),
 ('Aqara M3', ' m3 ', NULL),
 ('Aqara G5 Pro', ' g5 ', NULL),
 ('Aqara FP300', ' fp ?300 ', NULL),
 ('Aqara FP400', ' fp ?400 ', NULL),
 ('Apple TV', ' apple tv ', NULL),
 ('Tado X', ' tado ?x ', NULL),
 ('Nuki Smart Lock Ultra', ' nuki .*ultra ', NULL),
 ('ESP32 (component)', ' esp ?32', NULL);
SELECT m.model, count(DISTINCT key) chans, count(DISTINCT key) FILTER (WHERE NOT short) chans_long, count(DISTINCT id) videos,
       min(pub_local)::DATE first_day, max(pub_local)::DATE last_day
FROM m JOIN tt ON regexp_matches(tt.t, m.re) AND (m.not_re IS NULL OR NOT regexp_matches(tt.t, m.not_re))
GROUP BY 1 ORDER BY chans DESC, videos DESC;
-- the s1 / s3 / g5 / mini 2 / 4 pro / 3 pro n-grams from k10_ngrams: what are they?
SELECT g, string_agg(DISTINCT regexp_extract(tt.t, '(\S+ \S+ ' || replace(g, ' ', ' ') || ' \S+)', 1), ' | ') AS contexts
FROM (SELECT unnest(['s1','s3','g5','mini 2','4 pro','3 pro']) g) x JOIN tt ON tt.t LIKE '% ' || g || ' %'
GROUP BY 1;
