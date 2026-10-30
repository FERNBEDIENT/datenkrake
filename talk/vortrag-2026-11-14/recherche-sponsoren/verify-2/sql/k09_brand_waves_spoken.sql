-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k09_brand_waves_spoken.sql --limit 60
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
-- spoken: the brand said within 20 s of a sponsor phrase (segment level), description strict hits added
CREATE TEMP TABLE seg AS SELECT s.video_id, s.start_s, lower(s.text) AS t FROM transcript_segments s JOIN v ON v.id = s.video_id;
CREATE TEMP TABLE sw AS
SELECT video_id, start_s FROM seg
WHERE regexp_matches(t, 'sponsor|gesponsert|(wird|werden) (unterstützt|präsentiert) (von|durch)|in kooperation|in zusammenarbeit mit|werbung|rabattcode|gutscheincode|mit dem code|mit meinem code|zur verfügung gestellt');
CREATE TEMP TABLE near AS
SELECT DISTINCT seg.video_id, seg.start_s, seg.t FROM seg JOIN sw ON sw.video_id = seg.video_id AND seg.start_s BETWEEN sw.start_s - 20 AND sw.start_s + 20;
CREATE TEMP TABLE sp AS
SELECT DISTINCT b.brand, near.video_id FROM near JOIN brands b
  ON regexp_matches(near.t, b.rx || CASE b.brand WHEN 'aqara' THEN '|akara' WHEN 'switchbot' THEN '|switchboard' WHEN 'dreame' THEN '|dreamy' ELSE '' END);
CREATE TEMP TABLE u AS
SELECT brand, video_id FROM hv WHERE is_strict UNION SELECT brand, video_id FROM sp;
CREATE TEMP TABLE uv AS SELECT u.brand, u.video_id, v.key, v.pub_local FROM u JOIN v ON v.id = u.video_id WHERE u.brand <> 'home assistant';
SELECT brand, max(n71) AS max_ch_71h, max(n7d) AS max_ch_7d, arg_max(start, n71) AS start71 FROM (
  SELECT a.brand, a.video_id, a.pub_local AS start,
    count(DISTINCT b.key) FILTER (WHERE b.pub_local <= a.pub_local + INTERVAL 71 HOUR) n71,
    count(DISTINCT b.key) n7d
  FROM uv a JOIN uv b ON a.brand=b.brand AND b.pub_local >= a.pub_local AND b.pub_local < a.pub_local + INTERVAL 7 DAY
  GROUP BY 1,2,3) GROUP BY 1 ORDER BY 2 DESC, 3 DESC LIMIT 12;
SELECT uv.brand, uv.key, strftime(uv.pub_local,'%Y-%m-%d %H:%M') pub, uv.video_id, left(v.title,70) title FROM uv JOIN v ON v.id=uv.video_id
WHERE (uv.brand='aqara' AND uv.pub_local BETWEEN '2026-10-01' AND '2026-10-10') OR (uv.brand IN ('switchbot','ecoflow','shelly') AND uv.pub_local BETWEEN '2024-10-20' AND '2024-10-30')
ORDER BY 1, uv.pub_local;
