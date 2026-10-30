-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/01_sevdesk.sql --limit 60
-- (-X utf8 only so the Windows console can print umlauts and combining marks; the runner is unchanged)
-- sevDesk in YouTube's automatic captions. Videos of the 39 whose description (any version) names
-- sevdesk; in their transcripts every caption spelling of the brand, found by hand in the context
-- around "Buchhaltung", "Sponsor", "Partner", "unterstützt von", "vielen Dank an" and listed in _var.
-- Each variant is a regex on the lower-cased transcript; one hit = one spoken mention.
CREATE TEMP TABLE _vd AS
SELECT DISTINCT d.video_id FROM video_descriptions d JOIN v ON v.id = d.video_id
WHERE lower(d.description) LIKE '%sevdesk%';
CREATE TEMP TABLE _d AS
SELECT s.video_id, v.key, v.pub_local, string_agg(lower(s.text), ' ' ORDER BY s.idx) AS doc
FROM transcript_segments s JOIN v ON v.id = s.video_id
WHERE s.video_id IN (SELECT video_id FROM _vd) GROUP BY ALL;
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
 ('selbst ist (alles …)', 'und selbst ist alles was du von der online'),
 ('sevdesk (richtig)', 'sev ?desk');
-- @rows variants
SELECT r.label, sum(len(regexp_extract_all(d.doc, r.re))) AS mentions,
       count(*) FILTER (WHERE regexp_matches(d.doc, r.re)) AS videos,
       (min(d.pub_local) FILTER (WHERE regexp_matches(d.doc, r.re)))::DATE AS first_day,
       (max(d.pub_local) FILTER (WHERE regexp_matches(d.doc, r.re)))::DATE AS last_day
FROM _var r, _d d GROUP BY 1 HAVING sum(len(regexp_extract_all(d.doc, r.re))) > 0 OR r.label LIKE 'sevdesk%'
ORDER BY mentions DESC, label;
-- @values
SELECT (SELECT count(*) FROM _vd) AS videos_with_sevdesk_in_description,
       (SELECT count(DISTINCT v.key) FROM _vd JOIN v ON v.id = _vd.video_id) AS channels,
       (SELECT count(*) FROM _d) AS of_them_with_transcript,
       (SELECT count(*) FROM _var WHERE label NOT LIKE 'sevdesk%') AS spellings_listed,
       (SELECT sum(len(regexp_extract_all(d.doc, r.re))) FROM _var r, _d d WHERE r.label NOT LIKE 'sevdesk%') AS misheard_mentions,
       (SELECT count(DISTINCT d.video_id) FROM _var r, _d d WHERE r.label NOT LIKE 'sevdesk%' AND regexp_matches(d.doc, r.re)) AS videos_with_a_mention,
       (SELECT min(d.pub_local)::DATE FROM _var r, _d d WHERE r.label NOT LIKE 'sevdesk%' AND regexp_matches(d.doc, r.re)) AS first_spoken,
       (SELECT max(d.pub_local)::DATE FROM _var r, _d d WHERE r.label NOT LIKE 'sevdesk%' AND regexp_matches(d.doc, r.re)) AS last_spoken;
-- @values right
-- "sevdesk" written correctly in any transcript segment of the 39 channels
SELECT count(*) AS segments_with_sevdesk_spelled_right
FROM transcript_segments s JOIN v ON v.id = s.video_id
WHERE regexp_matches(lower(s.text), 'sev ?desk');
-- @rows by_year
SELECT year(d.pub_local) AS year, count(DISTINCT d.video_id) AS videos,
       string_agg(DISTINCT r.label, ', ' ORDER BY r.label) AS spellings
FROM _var r, _d d WHERE r.label NOT LIKE 'sevdesk%' AND regexp_matches(d.doc, r.re)
GROUP BY 1 ORDER BY 1;
-- @rows check: a few words around each hit, to confirm by eye
SELECT d.video_id, d.pub_local::DATE AS day, r.label,
       regexp_extract(d.doc, '((\S+ ){0,5}(' || r.re || ')( \S+){0,5})', 1) AS context
FROM _var r, _d d WHERE r.label NOT LIKE 'sevdesk%' AND regexp_matches(d.doc, r.re)
ORDER BY day, label;
