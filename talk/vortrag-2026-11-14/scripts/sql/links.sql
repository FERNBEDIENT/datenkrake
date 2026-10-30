-- method: Alle Links (http/https) in der aktuellen Beschreibung langer Videos der 39 Kanäle, jeder Link einzeln gezählt, auch wenn er als Vorlage in vielen Beschreibungen steht. Einteilung nach Adresse über eine Handliste: Amazon (amzn.to, amazon.*, link.amazon und Ähnliches), andere Partnerprogramme (AliExpress-, eBay-, Awin-, Tradedoubler-Links …), eigene Seiten der Creator (Blog, Forum, Podcast), eigene Kurzlinks, deren Ziel wir nicht sehen (jp-ho.me, zeug.cool, haus-auto.com …), Social Media, YouTube-Videos und Playlists, Unterstützen und eigene Produkte (Patreon, PayPal, Kanalmitgliedschaft, Merch, Kurse), Wissen (GitHub, Home-Assistant-Doku, Foren), Hersteller und Shops, fremde Kurzlinks (bit.ly …), Rest.
CREATE TEMP TABLE _cur AS
SELECT d.video_id, v.key, arg_max(d.description, d.last_seen_at) AS description
FROM video_descriptions d JOIN v ON v.id = d.video_id
WHERE NOT v.short GROUP BY 1, 2;
CREATE TEMP TABLE _lk AS
SELECT video_id, key, u.url, lower(regexp_extract(u.url, '^https?://(?:www\.)?([^/?#:]+)', 1)) AS host
FROM _cur, unnest(regexp_extract_all(description, 'https?://[^\s<>"\)\]]+')) u(url);
-- kind, host pattern (full match on the host), optional URL pattern; the first matching rule wins (prio).
-- haus-auto.com/p/amz/ goes to Amazon; its links to other shops (/p/ali/, /p/rei/ …) show the shop but
-- not whether it is a partner link, so they count as own short links.
CREATE TEMP TABLE _rule(prio INTEGER, kind VARCHAR, host_re VARCHAR, url_re VARCHAR);
INSERT INTO _rule VALUES
 (10, 'amazon', 'amzn\.to|amzn\.eu|link\.amazon|amzlink\.to|amazon\.[a-z.]+|amazon\.flotomation\.com|amazon\.tsh-social\.com', NULL),
 (11, 'amazon', 'haus-auto\.com', '/p/amz/'),
 (20, 'partner', 's\.click\.aliexpress\.com|ebay\.us|rover\.ebay\.com|tidd\.ly|awin1\.com|pvn\.mediamarkt\.de|prf\.hn|ts\.la|[a-z0-9-]+\.pxf\.io|[a-z0-9-]+\.sjv\.io|click\.linksynergy\.com|anrdoezrs\.net|jdoqocy\.com|tkqlhce\.com|dpbolvw\.net|kqzyfj\.com|shareasale\.com|go\.redirectingat\.com|ankerfast\.club|geni\.us|letyshops\.app\.link', NULL),
 (30, 'own_short', 'jp-ho\.me|zeug\.cool|haus-auto\.com|go\.simon42\.com|go\.smarthomeassistent\.de|technikinsi\.de|link\.nilson1489\.tv|prz\.io|dsh\.re', NULL),
 (40, 'support', 'patreon\.com|paypal\.com|paypal\.me|buymeacoffee\.com|ko-fi\.com|steadyhq\.com|streamlabs\.com|tipeee\.com|shop\.spreadshirt\.[a-z]+|[a-z0-9-]+\.myspreadshop\.[a-z]+|zeug\.shop|shop\.ctech\.media|merch\.smarthomeyourself\.de|udemy\.com|elopage\.com|digistore24\.com|teespring\.com', NULL),
 (41, 'support', '(m\.)?youtube\.com', '/join'),
 (50, 'video', 'youtu\.be', NULL),
 (51, 'video', '(m\.)?youtube\.com', 'watch\?|/playlist|/shorts/|/live/|/embed/'),
 (60, 'social', '(m\.)?youtube\.com|instagram\.com|facebook\.com|fb\.me|twitter\.com|x\.com|tiktok\.com|linkedin\.com|threads\.net|mastodon\.social|twitch\.tv|discord\.gg|discord\.com|whatsapp\.com|t\.me|reddit\.com|pinterest\.[a-z.]+|apple\.co|podcasts\.apple\.com|spoti\.fi|open\.spotify\.com|feeds\.feedburner\.com|bsky\.app|stomt\.com', NULL),
 (70, 'own_site', 'alles-automatisch\.de|verdrahtet\.info|smart-home-fox\.de|smarthomeassistent\.de|community\.smarthomeassistent\.de|smarthomeyourself\.(de|eu)|smart-live\.net|ctechmedia\.de|ctechtv\.tumblr\.com|alkly\.de|techpool-podcast\.de|smarthome-finder\.com|(community\.)?simon42\.com|smarthomeundmore\.de|smattex\.de|(community\.|smarthome\.)?smarterkram\.de|smartdome\.at|janpoertner\.de|tristans-smartes-heim\.de|meinesmartewelt\.de|meine-digitale-welt\.de|smartzeug\.com|smartrev\.de|haus-automatisierung\.com|draht-zu-smart\.de|spielundzeug\.(tv|com)|steuerdeinleben\.de|nilson1489\.tv|achnina\.info|stecker-checker\.de|tech-things\.de|techpool\.de|aber-einfach\.de|flotomation\.(de|com)|tflow-smarthome\.de|richardpolzer\.de|smarthuette\.de', NULL),
 (80, 'info', 'github\.com|gist\.github\.com|[a-z0-9-]+\.github\.io|(rc\.|my\.|community\.|developers\.)?home-assistant\.io|esphome\.io|community-smarthome\.com|makerworld\.com|thingiverse\.com|printables\.com|docs\.google\.com|heise\.de|[a-z]+\.wikipedia\.org|homematic-forum\.de|iobroker\.net|forum\.iobroker\.net|nodered\.org|zigbee2mqtt\.io|tasmota\.github\.io|ollama\.com|kicad(-pcb)?\.org|fhem\.de|forum\.fhem\.de|openhab\.org|hacs\.xyz|gitlab\.com', NULL),
 (90, 'brand', '([a-z0-9-]+\.)?(aqara|switch-bot|switchbot|shelly|ecoflow|roborock|dreame|ugreen|reolink|eufy|anker|nuki|tado|homematic-ip|homematic|philips-hue|meethue|bosch-smarthome|bosch|sonoff|itead|govee|meross|zendure|mova|ecovacs|narwal|tp-link|tapo|synology|netatmo|xiaomi|mi|ikea|avm|ui|ubiquiti|internxt|hellofresh|nordvpn|incogni|jackery|bluetti|tibber|smlight|geekom|x-sense|homey|dji|insta360|evehome|ezviz|tedee|nous|refoss|mammotion|segway|navimow|dyson|tineco|lidl|nanoleaf|seeedstudio|elecrow|pcbway|jlcpcb|ledvance|sevdesk|fonial|rhinoshield|aliexpress|ebay|mediamarkt|saturn|otto|conrad|voelkner|reichelt|berrybase|idealo|galaxus|notebooksbilliger|cyberport|alternate|mindfactory|der-grashuepfer-shop|tradingshenzhen|schweizerparts|tesla)\.[a-z.]+', NULL),
 (95, 'shortener', 'bit\.ly|tinyurl\.com|shorturl\.at|rb\.gy|t\.ly|is\.gd|ow\.ly|cutt\.ly|lnkd\.in|s\.id|tiny\.cc', NULL);
CREATE TEMP TABLE _kl AS
SELECT _lk.video_id, _lk.key, _lk.url, _lk.host,
       coalesce((SELECT r.kind FROM _rule r WHERE regexp_full_match(_lk.host, r.host_re) AND (r.url_re IS NULL OR regexp_matches(_lk.url, r.url_re)) ORDER BY r.prio LIMIT 1), 'other') AS kind
FROM _lk;
-- @rows
SELECT kind, count(*) AS links, count(*) / (SELECT count(*) FROM _kl) AS share, count(DISTINCT key) AS channels,
       count(DISTINCT video_id) AS descriptions
FROM _kl GROUP BY 1 ORDER BY links DESC, kind;
-- @rows hosts
-- the biggest hosts per kind, to check the table by eye
SELECT kind, host, count(*) AS links FROM _kl GROUP BY 1, 2 QUALIFY row_number() OVER (PARTITION BY kind ORDER BY count(*) DESC, host) <= 5 ORDER BY kind, links DESC, host;
-- @object record
-- the description with the most links, and what they are
WITH per AS (SELECT video_id, key, count(*) AS links FROM _kl GROUP BY 1, 2),
r AS (SELECT * FROM per ORDER BY links DESC, video_id LIMIT 1)
SELECT r.key AS ch, r.video_id, r.links, v.title, berlin(v.published_at)::DATE AS published,
       length((SELECT description FROM _cur WHERE video_id = r.video_id)) AS chars,
       length((SELECT description FROM _cur WHERE video_id = r.video_id)) / r.links AS chars_per_link,
       (SELECT count(*) FROM _kl WHERE video_id = r.video_id AND kind = 'amazon') AS amazon,
       (SELECT count(*) FROM _kl WHERE video_id = r.video_id AND kind = 'own_short') AS own_short,
       (SELECT links FROM per WHERE video_id <> r.video_id ORDER BY links DESC, video_id LIMIT 1) AS second_links,
       (SELECT key FROM per WHERE video_id <> r.video_id ORDER BY links DESC, video_id LIMIT 1) AS second_ch
FROM r JOIN v ON v.id = r.video_id;
-- @values
SELECT (SELECT count(*) FROM _kl) AS links, (SELECT count(*) FROM _cur) AS n,
       (SELECT count(DISTINCT video_id) FROM _kl) AS descriptions_with_links,
       (SELECT median(c) FROM (SELECT _cur.video_id, count(_kl.url) AS c FROM _cur LEFT JOIN _kl USING (video_id) GROUP BY 1)) AS median_links,
       (SELECT count(*) FROM _kl WHERE kind = 'other') / (SELECT count(*) FROM _kl) AS other_share,
       -- "zu euch selbst": own websites, social media and the own channel, support and merch
       (SELECT count(*) FROM _kl WHERE kind IN ('own_site', 'social', 'support')) / (SELECT count(*) FROM _kl) AS own_share,
       (SELECT count(*) FROM _kl WHERE key = 'fernbedient') AS fernbedient_links,
       (SELECT min(published_at) FROM v JOIN _cur ON _cur.video_id = v.id)::DATE AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to;
