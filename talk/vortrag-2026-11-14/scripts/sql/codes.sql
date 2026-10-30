-- method: Rabattcodes in allen gespeicherten Fassungen der Videobeschreibungen (seit Mai 2026 gelesen). Code = das Wort nach „Code“, „Rabattcode“, „Gutscheincode“ und Ähnlichem (oder vor „als Code“), Links vorher entfernt; es zählt, wenn es eine Ziffer enthält, in Großbuchstaben steht oder den Namen des Kanals enthält. Prozentsatz = die Zahl mit „%“ oder „Prozent“, die in derselben Zeile am nächsten am Code steht (bei „bis zu 30 % + zusätzliche 5 % mit dem Code …“ also die 5). Regelbasiert, nicht jeder Code von Hand geprüft. Amazon-Link = Link auf amzn.to, amazon.*, link.amazon, amzlink.to oder amzn.eu in der aktuellen Beschreibung.
-- Same code rules as recherche-sponsoren/codes-und-links/sql/_codes.py (checked in VERIFY-1.md, K05);
-- the percentage is the nearest one on the line, as in verify-1/sql/05_k05_codes.py,
-- written for DuckDB's regex engine (no lookbehind: a non-consuming start is replaced by a
-- consumed character that is not a letter, digit, "_" or "-").
CREATE TEMP TABLE _alias(key VARCHAR, alias VARCHAR);
INSERT INTO _alias VALUES
 ('achnina','achnina'),('achnina','ach'),('alex_kly','alkly'),('alex_kly','alexkly'),
 ('alles_automatisch','allesautomatisch'),('alles_automatisch','aat'),('alles_automatisch','allau'),
 ('ctech_media','ctech'),('flotomation','flotomation'),
 ('jan_poertner','janpoertner'),('jan_poertner','janpörtner'),('jan_poertner','janp'),
 ('marc_testet','marctestet'),('marc_testet','marcniemann'),('marc_testet','marc'),('marc_testet','testet'),('marc_testet','marctetet'),
 ('meine_smarte_welt','meinedigitalewelt'),('meine_smarte_welt','meinesmartewelt'),
 ('simon42','simon'),('smart_dome','smartdome'),('smart_home_more','smarthomemore'),
 ('smart_home_nerd','martinssh'),('smart_home_nerd','smarthomenerd'),('smart_live','smartlive'),
 ('smarterkram','smarterkram'),('smarthome_yourself','smarthomeyourself'),('smarthome_yourself','danielsch'),
 ('smarthomeassistent','smarthomeassistent'),('smarthomeassistent','smartassist'),('smarthomeassistent','florian'),('smarthomeassistent','sha'),
 ('smarthomefox','fox'),('smarthomefox','shf'),('smartrev','smartrev'),('smartzeug','smartzeug'),
 ('spiel_und_zeug','spielundzeug'),('spiel_und_zeug','spiel'),('spiel_und_zeug','zeug'),('spiel_und_zeug','suz'),('spiel_und_zeug','andreas'),
 ('stecker_checker','stecker'),('stecker_checker','steckerchecker'),('steuer_dein_leben','steuerdeinleben'),
 ('t_flow','tflow'),('t_flow','tsh'),('tech_sweety','techsweety'),
 ('technik_inside','technikinside'),('technik_inside','technik'),('technik_inside','inside'),
 ('techpool','techpool'),('tristan','tristan'),('tristan','tris'),('tristan','trik'),
 ('verdrahtet','verdrahtet'),('verdrahtet','verdra'),('verdrahtet','stefan');
-- every line of every stored description version
CREATE TEMP TABLE _ln AS
SELECT d.video_id, d.id AS did, v.key, v.published_at, s.i AS line_no, trim(s.l) AS line
FROM video_descriptions d JOIN v ON v.id = d.video_id,
     (SELECT unnest(string_split(d.description, chr(10))) AS l, generate_subscripts(string_split(d.description, chr(10)), 1) AS i) s
WHERE regexp_matches(lower(s.l), 'code');
CREATE TEMP TABLE _tok AS
SELECT DISTINCT video_id, did, line_no, key, published_at, line, regexp_replace(t, '^[-_]+|[-_]+$', '', 'g') AS tok
FROM (
  SELECT *, regexp_replace(line, '(?i)https?://\S+|\b[\w.-]+\.(de|com|to|ly|net|io|org|eu|at|ch|shop|cool|me)/\S*', ' ', 'g') AS clean FROM _ln
) x, unnest(list_concat(
  regexp_extract_all(clean, '(?i)(?:^|[^\pL\pN_\-])(?:rabatt|gutschein|coupon|discount|promo(?:tion)?|voucher|aktions)?[- ]?codes?\b(?:\s*(?:lautet|ist|:|=|für\s+\d+\s*%?\s*(?:rabatt)?\s*:?|\(?\d+\s*%\s*\)?:?))?[^A-Za-z0-9\n]{0,10}([A-Za-z0-9][A-Za-z0-9_\-]{2,24})', 1),
  regexp_extract_all(clean, '(?i)([A-Za-z0-9][A-Za-z0-9_\-]{2,24})["“”„''»«]?\s+als\s+(?:rabatt-?|gutschein-?)?code', 1))) u(t);
CREATE TEMP TABLE _code AS
SELECT t.*, upper(tok) AS code_u,
       EXISTS (SELECT 1 FROM _alias a WHERE a.key = t.key AND strpos(regexp_replace(lower(t.tok), '[^a-z0-9äöü]', '', 'g'), a.alias) > 0) AS own_name,
       TRY_CAST(regexp_extract(tok, '(\d+)$', 1) AS INTEGER) AS trail,
       -- the percentage nearest to the code on the line; a number glued to more digits ("100 %") is not one
       (list_sort(list_transform(
          regexp_extract_all(line, '(?i)(?:^|[^0-9.,])([0-9]{1,2}(?:[.,][0-9])?\s?(?:%|prozent|percent))', 1),
          g -> struct_pack(d := abs(strpos(line, g) - strpos(upper(line), upper(tok))),
                           p := TRY_CAST(replace(regexp_extract(g, '[0-9]+(?:[.,][0-9])?'), ',', '.') AS DOUBLE)))))[1].p AS pct
FROM _tok t
WHERE regexp_replace(lower(tok), '[^a-z0-9äöü]', '', 'g') NOT IN ('', '0')
  AND upper(tok) NOT IN ('HTTPS','YAML','JSON','ESPHOME','SNIPPETS','GITHUB','HACS','MQTT','NFC','WLAN','AMAZON','RABATT','EXTRA','CODE','OFF','NUR','FÜR','BEI','AUF')
  AND (CASE WHEN regexp_matches(tok, '\d') THEN NOT regexp_full_match(tok, '\d{1,2}')
            WHEN tok = upper(tok) AND regexp_matches(tok, '[A-Za-z]') AND length(tok) >= 4 THEN true
            ELSE EXISTS (SELECT 1 FROM _alias a WHERE a.key = t.key AND strpos(regexp_replace(lower(t.tok), '[^a-z0-9äöü]', '', 'g'), a.alias) > 0) END);
-- one row per channel and code; pcts = every percentage that stood on one of its lines;
-- code = the spelling used in the most videos (ties: alphabetical)
CREATE TEMP TABLE _form AS
SELECT key, code_u, tok FROM (
  SELECT key, code_u, tok, row_number() OVER (PARTITION BY key, code_u ORDER BY count(DISTINCT video_id) DESC, tok) AS rn
  FROM _code GROUP BY 1, 2, 3) WHERE rn = 1;
CREATE TEMP TABLE _pair AS
SELECT c.key, c.code_u, bool_or(c.own_name) AS own_name, any_value(c.trail) AS trail,
       any_value(f.tok) AS code, list(DISTINCT c.pct) FILTER (WHERE c.pct IS NOT NULL) AS pcts,
       count(DISTINCT c.video_id) AS videos, min(c.published_at) AS first_utc, max(c.published_at) AS last_utc
FROM _code c JOIN _form f USING (key, code_u) GROUP BY 1, 2;
CREATE TEMP TABLE _offer AS
SELECT key, code_u, pct, count(DISTINCT video_id) AS videos FROM _code WHERE pct IS NOT NULL GROUP BY 1, 2, 3;
-- @rows
-- the codes with the channel's name, a number at the end and that number as the percentage on the line
-- plain = the name part is clear: an alias of 4+ letters, or a short alias followed only by the number (AAT10)
SELECT key AS ch, code, trail AS pct, videos, first_utc::DATE AS first_day, last_utc::DATE AS last_day,
       EXISTS (SELECT 1 FROM _alias a WHERE a.key = _pair.key AND (
                 (length(a.alias) >= 4 AND strpos(regexp_replace(lower(code), '[^a-z0-9äöü]', '', 'g'), a.alias) > 0)
                 OR regexp_full_match(regexp_replace(lower(code), '[^a-z0-9äöü]', '', 'g'), a.alias || '[0-9]+'))) AS plain
FROM _pair WHERE own_name AND trail IS NOT NULL AND list_contains(pcts, trail::DOUBLE)
ORDER BY videos DESC, ch, code;
-- @rows mismatch
-- the codes with the channel's name, a number at the end and a percentage on the line, where the
-- number is not that percentage; year = the number is a year from 2015 to 2030
SELECT key AS ch, code, trail AS number, list_sort(pcts) AS pcts, videos, (trail BETWEEN 2015 AND 2030) AS year,
       strpos((SELECT title FROM ch WHERE ch.key = _pair.key), trail::VARCHAR) > 0 AS in_channel_name,
       first_utc::DATE AS first_day
FROM _pair WHERE own_name AND trail IS NOT NULL AND len(pcts) > 0 AND NOT list_contains(pcts, trail::DOUBLE)
ORDER BY videos DESC, ch, code;
-- @rows pct_hist
SELECT pct, count(*) AS offers, count(DISTINCT key) AS channels FROM _offer GROUP BY 1 ORDER BY 1;
-- @object record
-- the highest percentage next to a code; the product is named by the link domain on that line or
-- the line before it, written as it appears in the text ("internxt.com" -> "Internxt")
WITH r AS (
  SELECT o.key, o.code_u, o.pct, o.videos, p.code FROM _offer o JOIN _pair p USING (key, code_u)
  ORDER BY o.pct DESC, o.videos DESC, o.key, o.code_u LIMIT 1),
src AS (
  SELECT c.did, c.line_no, c.line, c.published_at FROM _code c JOIN r ON c.key = r.key AND c.code_u = r.code_u AND c.pct = r.pct
  ORDER BY c.published_at, c.did, c.line_no LIMIT 1),
ctx AS (
  SELECT string_agg(s.l, ' ' ORDER BY s.i) AS context
  FROM video_descriptions d JOIN src ON d.id = src.did,
       (SELECT unnest(string_split(d.description, chr(10))) AS l, generate_subscripts(string_split(d.description, chr(10)), 1) AS i) s
  WHERE s.i BETWEEN src.line_no - 1 AND src.line_no),
dom AS (SELECT regexp_extract(context, 'https?://(?:www\.)?([A-Za-z0-9\-]+)\.', 1) AS domain, context FROM ctx)
SELECT r.key AS ch, r.code, r.pct, r.videos, src.line,
       nullif(regexp_extract(dom.context, '(?i)(?:^|[^/.\pL\pN])(' || dom.domain || ')(?:[^.\pL\pN]|$)', 1), '') AS brand,
       (SELECT min(c.published_at)::DATE FROM _code c WHERE c.key = r.key AND c.code_u = r.code_u AND c.pct = r.pct) AS first_day,
       (SELECT max(c.published_at)::DATE FROM _code c WHERE c.key = r.key AND c.code_u = r.code_u AND c.pct = r.pct) AS last_day
FROM r, src, dom;
-- @values
WITH cur AS (
  SELECT d.video_id, v.key, v.short, arg_max(d.description, d.last_seen_at) AS description
  FROM video_descriptions d JOIN v ON v.id = d.video_id GROUP BY 1, 2, 3),
amz AS (SELECT *, regexp_matches(lower(description), 'amzn\.to/|amzn\.eu/|amzlink\.to/|link\.amazon/|amazon\.[a-z]{2,3}(\.[a-z]{2})?/') AS amazon FROM cur)
SELECT (SELECT count(DISTINCT d.video_id) FROM video_descriptions d JOIN v ON v.id = d.video_id) AS n,
       (SELECT count(*) FROM _pair) AS codes,
       (SELECT count(DISTINCT key) FROM _pair) AS code_channels,
       (SELECT count(DISTINCT video_id) FROM _code) AS code_videos,
       (SELECT count(*) FROM _pair WHERE own_name) AS own_name_codes,
       (SELECT count(*) FROM _pair WHERE own_name AND trail IS NOT NULL) AS own_name_with_number,
       (SELECT count(*) FROM _pair WHERE own_name AND trail IS NOT NULL AND len(pcts) > 0) AS number_and_pct,
       (SELECT count(*) FROM _pair WHERE own_name AND trail IS NOT NULL AND list_contains(pcts, trail::DOUBLE)) AS number_is_pct,
       (SELECT count(DISTINCT key) FROM _pair WHERE own_name AND trail IS NOT NULL AND list_contains(pcts, trail::DOUBLE)) AS number_is_pct_channels,
       (SELECT count(*) FROM _offer) AS offers,
       (SELECT count(*) FROM _offer WHERE pct IN (5, 10)) AS offers_5_or_10,
       (SELECT count(*) FROM _offer WHERE pct IN (5, 10)) / (SELECT count(*) FROM _offer) AS share_5_or_10,
       (SELECT count(DISTINCT key) FROM _offer) AS offer_channels,
       (SELECT median(pct) FROM _offer) AS median_pct,
       (SELECT count(*) FROM amz WHERE NOT short) AS long_descriptions,
       (SELECT count(*) FROM amz WHERE NOT short AND amazon) AS long_with_amazon,
       (SELECT avg(amazon::INTEGER) FROM amz WHERE NOT short) AS long_amazon_share,
       (SELECT count(DISTINCT key) FROM amz WHERE amazon) AS amazon_channels,
       (SELECT count(*) FROM _pair WHERE key = 'fernbedient') AS fernbedient_codes,
       (SELECT count(*) FROM amz WHERE key = 'fernbedient' AND amazon) AS fernbedient_amazon,
       (SELECT count(*) FROM amz WHERE key = 'fernbedient') AS fernbedient_descriptions,
       (SELECT min(published_at) FROM _code)::DATE AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to;
-- @values fernbedient
-- our own line about advertising (none): the description says it, so the slide can quote it
SELECT (SELECT min(trim(l)) FROM video_descriptions d JOIN v ON v.id = d.video_id,
          unnest(string_split(d.description, chr(10))) s(l)
        WHERE v.key = 'fernbedient' AND regexp_matches(lower(l), 'werbung')) AS werbung_line;
