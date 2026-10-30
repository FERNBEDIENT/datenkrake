-- method: Markennamen in YouTubes automatischen Untertiteln (nicht übersetzt) der 39 Kanäle, gezählt im ganzen Text eines Videos. Richtig = so geschrieben wie vom Hersteller (auch getrennt); falsch = eine von Hand ausgewählte Verhörung („Akara“, „Dreamy“, „Naval“, „Switchboard“ …), gefunden über Lautähnlichkeit in Videos, deren Beschreibung die Marke nennt, und im Zusammenhang gelesen. Die Liste der Verhörungen ist eine Untergrenze. sevDesk: von Hand gesammelte Schreibweisen in den Videos mit sevDesk in der Beschreibung.
-- Lists from recherche-sponsoren/wie-gesagt/sql/02_marken_verhoerer.sql and 01_sevdesk.sql,
-- checked in VERIFY-2.md (K13, K14). Only automatic captions: one sevDesk video has its own track.
CREATE TEMP TABLE _d AS
SELECT s.video_id, v.key, v.published_at,
       ' ' || regexp_replace(string_agg(lower(s.text), ' ' ORDER BY s.idx), '[^a-zäöüß0-9]+', ' ', 'g') || ' ' AS doc,
       string_agg(lower(s.text), ' ' ORDER BY s.idx) AS raw
FROM transcript_segments s JOIN v ON v.id = s.video_id
JOIN transcripts t ON t.video_id = s.video_id AND t.is_generated AND NOT t.is_translated
GROUP BY ALL;
CREATE TEMP TABLE _b(brand VARCHAR, kind VARCHAR, spelling VARCHAR, re VARCHAR);
INSERT INTO _b VALUES
 ('Aqara','right','Aqara',' aqara '), ('Aqara','wrong','Akara',' akara '), ('Aqara','wrong','Acara',' acara '), ('Aqara','wrong','Aquara',' aquara '),
 ('Dreame','right','Dreame',' dreame '), ('Dreame','wrong','Dreamy',' dreamys? '), ('Dreame','wrong','Dreami',' dreami '),
 ('Narwal','right','Narwal',' narwal '), ('Narwal','wrong','Naval',' naval '),
 ('SwitchBot','right','SwitchBot',' switch ?bots? '), ('SwitchBot','wrong','Switchboard',' switch ?board'), ('SwitchBot','wrong','Switchbard',' switchbard'),
 ('SwitchBot','wrong','Switchpot',' switchpot'), ('SwitchBot','wrong','Switchboot',' switchboot'), ('SwitchBot','wrong','Switchbort',' switchbort');
CREATE TEMP TABLE _c AS
SELECT b.brand, b.kind, b.spelling, d.key, d.video_id, len(regexp_extract_all(d.doc, b.re)) AS n
FROM _b b, _d d WHERE regexp_matches(d.doc, b.re);
-- @rows
SELECT brand, sum(n) FILTER (WHERE kind = 'right') AS right_n, sum(n) FILTER (WHERE kind = 'wrong') AS wrong_n, sum(n) AS total,
       sum(n) FILTER (WHERE kind = 'wrong') / sum(n) AS wrong_share,
       (SELECT spelling FROM _c c2 WHERE c2.brand = _c.brand AND c2.kind = 'wrong' GROUP BY spelling ORDER BY sum(n) DESC, spelling LIMIT 1) AS top_wrong,
       (SELECT sum(n) FROM _c c2 WHERE c2.brand = _c.brand AND c2.kind = 'wrong' GROUP BY spelling ORDER BY sum(n) DESC, spelling LIMIT 1) AS top_wrong_n,
       count(DISTINCT video_id) AS videos, count(DISTINCT key) AS channels
FROM _c GROUP BY brand ORDER BY wrong_share DESC, brand;
-- sevDesk (Spiel und Zeug's partner): every caption spelling found by hand around "Buchhaltung",
-- "Sponsor", "Partner", "unterstützt von", "vielen Dank an"
CREATE TEMP TABLE _var(label VARCHAR, re VARCHAR);
INSERT INTO _var VALUES
 ('sfdesk', '\bsfdesk'), ('sefdesk', '\bsefdesk'), ('safdesk', '\bsafdesk'), ('sfdisk', '\bsfdisk'),
 ('safdisk', '\bsafdisk'), ('sfdk', '\bsfdk\b'), ('sefex', '\bsefex\b'), ('cefdex', '\bcefdex\b'),
 ('seftdesk', '\bseftdesk'), ('sfest', '\bsfest\b'), ('sefesk', '\bsefesk'), ('selfdesk', '\bselfdesk'),
 ('sfesk', '\bsfesk'), ('sest', '\bsest wieder'), ('sft', '\bsft für die unterstützung'),
 ('cfds', '\bcfds\b'), ('sef das', '\bsef das liest'),
 ('säfte ist', '\bsäfte ist\b'), ('safed ist', '\bsafed ist'), ('heftes ist', '\bheftes ist'),
 ('das heft ist', '\bheft ist\b'), ('heftig an', 'mal heftig an meine buchhaltung'),
 ('tesco seine web', '\btesco seine'), ('zew test', '\bzew test'), ('sexy seine web', '\bsexy seine web'),
 ('sap des', '\bsap des\b'), ('lanxess', '\blanxess\b'),
 ('selbst ist (alles …)', 'und selbst ist alles was du von der online');
CREATE TEMP TABLE _sd AS
SELECT _d.* FROM _d WHERE _d.video_id IN (
  SELECT DISTINCT d.video_id FROM video_descriptions d JOIN v ON v.id = d.video_id WHERE lower(d.description) LIKE '%sevdesk%');
CREATE TEMP TABLE _sh AS
SELECT r.label, d.video_id, d.published_at, len(regexp_extract_all(d.raw, r.re)) AS n
FROM _var r, _sd d WHERE regexp_matches(d.raw, r.re);
-- @values sevdesk
SELECT (SELECT count(DISTINCT label) FROM _sh) AS spellings,
       (SELECT sum(n) FROM _sh) AS mentions,
       (SELECT count(DISTINCT video_id) FROM _sh) AS videos,
       (SELECT min(published_at) FROM _sh)::DATE AS first_spoken,
       (SELECT max(published_at) FROM _sh)::DATE AS last_spoken,
       (SELECT count(DISTINCT key) FROM _sd) AS channels,
       -- written correctly in any transcript of the 39 (automatic or not)
       (SELECT count(DISTINCT s.video_id) FROM transcript_segments s JOIN v ON v.id = s.video_id WHERE regexp_matches(lower(s.text), 'sev ?-?desk')) AS right_videos;
-- @values
SELECT (SELECT count(*) FROM _d) AS n,
       (SELECT min(published_at) FROM _d)::DATE AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to;
