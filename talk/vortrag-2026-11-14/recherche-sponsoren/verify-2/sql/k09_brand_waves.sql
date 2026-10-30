-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k09_brand_waves.sql --limit 60
-- K09, independent rule: widest wave per brand (distinct channels of the 39 within 71 h and 7 days)
-- strict = the description line names the brand and has a creator-style code, or a disclosure
--          word and no affiliate-link marker;  loose = brand + disclosure word or code, affiliate lines included
CREATE TEMP TABLE brands(brand VARCHAR, rx VARCHAR);
INSERT INTO brands VALUES ('aqara','aqara'),('switchbot','switch ?bot'),('shelly','\bshelly'),('ecoflow','eco ?flow'),
 ('roborock','robo ?rock'),('dreame','\bdreame'),('ugreen','\bu ?green'),('reolink','reolink'),('eufy','\beufy'),
 ('anker','\banker\b|solix|soundcore'),('nuki','\bnuki\b'),('tado','\btado'),('homematic','homematic'),('hue','philips hue|\bhue\b'),
 ('bosch','\bbosch\b'),('sonoff','sonoff'),('govee','govee'),('meross','meross'),('zendure','zendure'),('mova','\bmova\b'),
 ('ecovacs','ecovacs|deebot'),('narwal','narwal'),('tapo','\btapo\b|tp-link'),('synology','synology'),('netatmo','netatmo'),
 ('xiaomi','xiaomi'),('ikea','\bikea\b'),('avm','fritz|\bavm\b'),('unifi','unifi|ubiquiti'),('sevdesk','sev ?desk'),
 ('hellofresh','hello ?fresh'),('nordvpn','nord ?vpn'),('incogni','incogni'),('jackery','jackery'),('bluetti','bluetti'),
 ('tibber','tibber'),('smlight','smlight|slzb'),('geekom','geekom'),('x-sense','x-? ?sense'),('homey','\bhomey\b'),
 ('dji','\bdji\b'),('insta360','insta ?360'),('eve','\beve (energy|motion|door|thermo|weather|aqua|room|cam|play)'),('ezviz','ezviz'),
 ('tedee','tedee'),('nous','\bnous\b'),('refoss','refoss'),('mammotion','mammotion|luba'),('segway','segway|navimow'),
 ('dyson','dyson'),('energieleser','energieleser|stromleser'),('tineco','tineco'),('lidl','\blidl\b'),('nanoleaf','nanoleaf'),('home assistant','home ?assistant|nabu ?casa');
CREATE TEMP TABLE lines AS
SELECT DISTINCT d.video_id, trim(l.line) AS line
FROM video_descriptions d JOIN v ON v.id = d.video_id, unnest(string_split(d.description, chr(10))) l(line)
WHERE regexp_matches(lower(l.line), 'werbung|anzeige|gesponsert|sponsor|kooperation|zusammenarbeit|unterstützt|code|gutschein|partnerschaft');
CREATE TEMP TABLE cl AS
SELECT video_id, line,
  regexp_replace(lower(line), '#?(unbezahlte|unbeauftragte) ?werbung|#?werbung ?(wegen|aufgrund|durch|da) ?(marken|namens) ?nennung|#?werbung ?(wegen|durch) ?verlinkung|#?werbung ?selbst ?gekauft', '', 'g') AS l,
  regexp_matches(line, '(?i:code|gutschein\w*)\W{0,8}[A-Z0-9]*[A-Z][A-Z0-9]{3,}') AS code
FROM lines;
CREATE TEMP TABLE hits AS
SELECT DISTINCT cl.video_id, b.brand,
  (code OR (regexp_matches(l, 'werbung|\(anzeige\)|anzeige\s*[|:]|#anzeige|gesponsert|sponsor|kooperation|zusammenarbeit mit|unterstützt (von|durch)|bezahlte partnerschaft')
            AND NOT regexp_matches(l, 'amzn\.|amazon\.de/|link\.amazon|a\.co/|affiliate|partnerlink|partner-link|provision|\(\*\)|\*\s*$|amazon-partner'))) AS is_strict,
  (code OR regexp_matches(l, 'werbung|anzeige|gesponsert|sponsor|kooperation|zusammenarbeit mit|unterstützt (von|durch)')) AS is_loose
FROM cl JOIN brands b ON regexp_matches(cl.l, b.rx);
CREATE TEMP TABLE hv AS
SELECT h.brand, h.video_id, v.key, v.pub_local, bool_or(is_strict) is_strict, bool_or(is_loose) is_loose FROM hits h JOIN v ON v.id = h.video_id GROUP BY ALL;
-- widest window per brand, strict rule
SELECT a.brand, max(n71) AS max_ch_71h, max(n7d) AS max_ch_7d FROM (
  SELECT a.brand, a.video_id,
    count(DISTINCT b.key) FILTER (WHERE b.pub_local <= a.pub_local + INTERVAL 71 HOUR) n71,
    count(DISTINCT b.key) n7d
  FROM hv a JOIN hv b ON a.brand=b.brand AND b.pub_local >= a.pub_local AND b.pub_local < a.pub_local + INTERVAL 7 DAY
  WHERE a.is_strict AND b.is_strict GROUP BY 1,2) a GROUP BY 1 ORDER BY 2 DESC, 3 DESC LIMIT 12;
-- loose rule (affiliate "Werbung" lines included)
SELECT a.brand, max(n71) AS max_ch_71h, max(n7d) AS max_ch_7d, arg_max(start, n7d) AS start7d FROM (
  SELECT a.brand, a.video_id, a.pub_local AS start,
    count(DISTINCT b.key) FILTER (WHERE b.pub_local <= a.pub_local + INTERVAL 71 HOUR) n71,
    count(DISTINCT b.key) n7d
  FROM hv a JOIN hv b ON a.brand=b.brand AND b.pub_local >= a.pub_local AND b.pub_local < a.pub_local + INTERVAL 7 DAY
  WHERE a.is_loose AND b.is_loose GROUP BY 1,2,3) a GROUP BY 1 ORDER BY 2 DESC, 3 DESC LIMIT 12;
-- Aqara Oct 2026 under both rules
SELECT brand, key, strftime(pub_local,'%d.%m. %H:%M') pub, video_id, is_strict, is_loose FROM hv
WHERE brand='aqara' AND pub_local BETWEEN '2026-09-28' AND '2026-10-12' ORDER BY pub_local;
-- long videos in the Prime Deal Days window 29.09.-07.10.2026 with a strict hit for any listed brand (side number in the candidate: 8 of 43)
SELECT count(DISTINCT v.id) FILTER (WHERE hv.is_strict) AS long_with_strict_line, count(DISTINCT v.id) AS long_videos,
       list(DISTINCT v.key || ':' || hv.brand) FILTER (WHERE hv.is_strict) AS which
FROM v LEFT JOIN hv ON hv.video_id = v.id
WHERE NOT v.short AND v.pub_local >= '2026-09-29' AND v.pub_local < '2026-10-08';
