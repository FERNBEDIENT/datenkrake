-- method: Eine Marke zählt in einem Video, wenn eine Zeile der Beschreibung (irgendeine gespeicherte Fassung) sie nennt und einen Rabattcode oder einen Werbehinweis trägt („Werbung“, „Sponsor“, „Kooperation“, „unterstützt von“ …; reine Affiliate-Linklisten zählen nicht), oder wenn sie im Transkript höchstens 20 Sekunden neben „Sponsor“, „Werbung“, „unterstützt von“, „mit meinem Code“ und Ähnlichem fällt. Eine feste Markenliste, 39 Kanäle. Welle = die meisten verschiedenen Kanäle einer Marke innerhalb von 72 Stunden; zum Vergleich die breiteste Woche jeder anderen Marke. Ohne LLM-Daten.
-- Rule from recherche-sponsoren/verify-2/sql/k09_brand_waves_spoken.sql (VERIFY-2.md, K09).
CREATE TEMP TABLE _brand(brand VARCHAR, name VARCHAR, rx VARCHAR);
INSERT INTO _brand VALUES ('aqara','Aqara','aqara'),('switchbot','SwitchBot','switch ?bot'),('shelly','Shelly','\bshelly'),('ecoflow','EcoFlow','eco ?flow'),
 ('roborock','Roborock','robo ?rock'),('dreame','Dreame','\bdreame'),('ugreen','UGREEN','\bu ?green'),('reolink','Reolink','reolink'),('eufy','eufy','\beufy'),
 ('anker','Anker','\banker\b|solix|soundcore'),('nuki','Nuki','\bnuki\b'),('tado','tado','\btado'),('homematic','Homematic','homematic'),('hue','Philips Hue','philips hue|\bhue\b'),
 ('bosch','Bosch','\bbosch\b'),('sonoff','SONOFF','sonoff'),('govee','Govee','govee'),('meross','Meross','meross'),('zendure','Zendure','zendure'),('mova','MOVA','\bmova\b'),
 ('ecovacs','Ecovacs','ecovacs|deebot'),('narwal','Narwal','narwal'),('tapo','Tapo','\btapo\b|tp-link'),('synology','Synology','synology'),('netatmo','Netatmo','netatmo'),
 ('xiaomi','Xiaomi','xiaomi'),('ikea','IKEA','\bikea\b'),('avm','AVM','fritz|\bavm\b'),('unifi','Ubiquiti','unifi|ubiquiti'),('sevdesk','sevDesk','sev ?desk'),
 ('hellofresh','HelloFresh','hello ?fresh'),('nordvpn','NordVPN','nord ?vpn'),('incogni','Incogni','incogni'),('jackery','Jackery','jackery'),('bluetti','BLUETTI','bluetti'),
 ('tibber','Tibber','tibber'),('smlight','SMLIGHT','smlight|slzb'),('geekom','GEEKOM','geekom'),('x-sense','X-Sense','x-? ?sense'),('homey','Homey','\bhomey\b'),
 ('dji','DJI','\bdji\b'),('insta360','Insta360','insta ?360'),('eve','Eve','\beve (energy|motion|door|thermo|weather|aqua|room|cam|play)'),('ezviz','EZVIZ','ezviz'),
 ('tedee','tedee','tedee'),('nous','NOUS','\bnous\b'),('refoss','Refoss','refoss'),('mammotion','Mammotion','mammotion|luba'),('segway','Segway','segway|navimow'),
 ('dyson','Dyson','dyson'),('energieleser','Energieleser','energieleser|stromleser'),('tineco','Tineco','tineco'),('lidl','Lidl','\blidl\b'),('nanoleaf','Nanoleaf','nanoleaf');
-- description lines with a code or a disclosure word, the disclosure hashtags for unpaid mentions removed
CREATE TEMP TABLE _dl AS
SELECT DISTINCT d.video_id, trim(l.line) AS line
FROM video_descriptions d JOIN v ON v.id = d.video_id, unnest(string_split(d.description, chr(10))) l(line)
WHERE regexp_matches(lower(l.line), 'werbung|anzeige|gesponsert|sponsor|kooperation|zusammenarbeit|unterstützt|code|gutschein|partnerschaft');
CREATE TEMP TABLE _dc AS
SELECT video_id,
  regexp_replace(lower(line), '#?(unbezahlte|unbeauftragte) ?werbung|#?werbung ?(wegen|aufgrund|durch|da) ?(marken|namens) ?nennung|#?werbung ?(wegen|durch) ?verlinkung|#?werbung ?selbst ?gekauft', '', 'g') AS l,
  regexp_matches(line, '(?i:code|gutschein\w*)\W{0,8}[A-Z0-9]*[A-Z][A-Z0-9]{3,}') AS code
FROM _dl;
CREATE TEMP TABLE _desc AS
SELECT DISTINCT _dc.video_id, b.brand
FROM _dc JOIN _brand b ON regexp_matches(_dc.l, b.rx)
WHERE code OR (regexp_matches(l, 'werbung|\(anzeige\)|anzeige\s*[|:]|#anzeige|gesponsert|sponsor|kooperation|zusammenarbeit mit|unterstützt (von|durch)|bezahlte partnerschaft')
               AND NOT regexp_matches(l, 'amzn\.|amazon\.de/|link\.amazon|a\.co/|affiliate|partnerlink|partner-link|provision|\(\*\)|\*\s*$|amazon-partner'));
-- spoken: the brand (with the captions' usual spellings) within 20 s of a sponsor phrase
CREATE TEMP TABLE _seg AS SELECT s.video_id, s.start_s, lower(s.text) AS t FROM transcript_segments s JOIN v ON v.id = s.video_id;
CREATE TEMP TABLE _sw AS
SELECT video_id, start_s FROM _seg
WHERE regexp_matches(t, 'sponsor|gesponsert|(wird|werden) (unterstützt|präsentiert) (von|durch)|in kooperation|in zusammenarbeit mit|werbung|rabattcode|gutscheincode|mit dem code|mit meinem code|zur verfügung gestellt');
CREATE TEMP TABLE _near AS
SELECT DISTINCT _seg.video_id, _seg.start_s, _seg.t FROM _seg JOIN _sw ON _sw.video_id = _seg.video_id AND _seg.start_s BETWEEN _sw.start_s - 20 AND _sw.start_s + 20;
CREATE TEMP TABLE _spoken AS
SELECT DISTINCT b.brand, _near.video_id FROM _near JOIN _brand b
  ON regexp_matches(_near.t, b.rx || CASE b.brand WHEN 'aqara' THEN '|akara' WHEN 'switchbot' THEN '|switchboard' WHEN 'dreame' THEN '|dreamy' ELSE '' END);
CREATE TEMP TABLE _bv AS
SELECT u.brand, u.video_id, v.key, v.published_at, v.title,
       bool_or(u.src = 'desc') AS in_description, bool_or(u.src = 'spoken') AS spoken
FROM (SELECT brand, video_id, 'desc' AS src FROM _desc UNION ALL SELECT brand, video_id, 'spoken' FROM _spoken) u
JOIN v ON v.id = u.video_id GROUP BY 1, 2, 3, 4, 5;
-- for every video: how many channels ran the same brand in the 72 hours and the 7 days from there
CREATE TEMP TABLE _win AS
SELECT a.brand, a.video_id, a.published_at AS start_utc,
       count(DISTINCT b.key) FILTER (WHERE b.published_at < a.published_at + INTERVAL 72 HOUR) AS ch_72h,
       count(DISTINCT b.key) AS ch_7d
FROM _bv a JOIN _bv b ON a.brand = b.brand AND b.published_at >= a.published_at AND b.published_at < a.published_at + INTERVAL 7 DAY
GROUP BY 1, 2, 3;
CREATE TEMP TABLE _wave AS
SELECT brand, start_utc FROM _win ORDER BY ch_72h DESC, start_utc, brand LIMIT 1;
-- @rows
-- the wave: the first video of every channel inside the 72 hours
SELECT key AS ch, min(published_at) AS published_utc, arg_min(video_id, published_at) AS video_id, arg_min(title, published_at) AS title,
       arg_min(in_description, published_at) AS in_description, arg_min(spoken, published_at) AS spoken
FROM _bv, _wave
WHERE _bv.brand = _wave.brand AND _bv.published_at >= _wave.start_utc AND _bv.published_at < _wave.start_utc + INTERVAL 72 HOUR
GROUP BY key ORDER BY published_utc, ch;
-- @rows other_brands
-- the widest week of every other brand
SELECT b.name AS brand, max(w.ch_7d) AS channels_7d, max(w.ch_72h) AS channels_72h,
       min(w.start_utc) FILTER (WHERE w.ch_7d = (SELECT max(w2.ch_7d) FROM _win w2 WHERE w2.brand = w.brand))::DATE AS week_from
FROM _win w JOIN _brand b USING (brand) WHERE w.brand <> (SELECT brand FROM _wave)
GROUP BY 1 ORDER BY channels_7d DESC, channels_72h DESC, brand LIMIT 5;
-- @values
WITH r AS (
  SELECT key, min(published_at) AS t FROM _bv, _wave
  WHERE _bv.brand = _wave.brand AND _bv.published_at >= _wave.start_utc AND _bv.published_at < _wave.start_utc + INTERVAL 72 HOUR GROUP BY 1)
SELECT (SELECT name FROM _brand WHERE brand = (SELECT brand FROM _wave)) AS brand,
       (SELECT count(*) FROM r) AS channels,
       (SELECT min(t) FROM r) AS first_utc, (SELECT max(t) FROM r) AS last_utc,
       date_diff('second', (SELECT min(t) FROM r), (SELECT max(t) FROM r)) / 3600 AS span_hours,
       (SELECT max(ch_7d) FROM _win WHERE brand <> (SELECT brand FROM _wave)) AS next_brand_channels_7d,
       -- the event the creators named in these descriptions
       (SELECT count(DISTINCT d.video_id) FROM video_descriptions d JOIN _bv ON _bv.video_id = d.video_id, _wave
        WHERE _bv.brand = _wave.brand AND _bv.published_at >= _wave.start_utc AND _bv.published_at < _wave.start_utc + INTERVAL 72 HOUR
          AND regexp_matches(lower(d.description), 'prime ?(deal ?days|day)')) AS videos_naming_prime_days,
       (SELECT count(*) FROM _brand) AS brands_checked,
       (SELECT count(*) FROM _bv) AS n,
       (SELECT min(published_at) FROM _bv)::DATE AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to;
