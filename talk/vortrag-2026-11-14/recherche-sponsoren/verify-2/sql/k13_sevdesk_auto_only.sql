-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k13_sevdesk_auto_only.sql --limit 120
-- K13: the researcher's variant list (copied from wie-gesagt/sql/01_sevdesk.sql), counted on automatic captions only
-- (transcripts.is_generated), plus a count of sevDesk ad videos by a block rule instead of a line rule.
CREATE TEMP TABLE _vd AS
SELECT DISTINCT d.video_id FROM video_descriptions d JOIN v ON v.id = d.video_id
WHERE lower(d.description) LIKE '%sevdesk%';
CREATE TEMP TABLE _d AS
SELECT s.video_id, v.key, v.pub_local, string_agg(lower(s.text), ' ' ORDER BY s.idx) AS doc
FROM transcript_segments s JOIN v ON v.id = s.video_id
WHERE s.video_id IN (SELECT video_id FROM _vd) AND s.video_id IN (SELECT video_id FROM transcripts WHERE is_generated) GROUP BY ALL;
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
SELECT count(DISTINCT d.video_id) auto_videos_with_mention, sum(len(regexp_extract_all(d.doc, r.re))) mentions, count(DISTINCT r.label) spellings,
       min(d.pub_local)::DATE first_day, max(d.pub_local)::DATE last_day
FROM _var r, _d d WHERE r.label NOT LIKE 'sevdesk%' AND regexp_matches(d.doc, r.re);
-- sevDesk ad videos, block rule: a description version that names sevdesk AND has an SUZ code, a
-- "kostenlos testen"/"Spare jetzt" call, a sevdesk chapter or "Sponsor"; the bare footer
-- "Meine Buchhaltungssoftware: ..." alone does not count. Plus videos with a spoken (misheard) read.
CREATE TEMP TABLE ad AS
SELECT DISTINCT v.id, v.pub_local FROM v JOIN video_descriptions d ON d.video_id = v.id
WHERE v.key='spiel_und_zeug' AND regexp_matches(lower(d.description), 'sev ?desk')
  AND regexp_matches(regexp_replace(d.description, 'Meine Buchhaltungssoftware: \S+', '', 'g'),
      '(?i)SUZ20[0-9][0-9]|SUZ60PRO|sev ?desk[^\n]{0,40}kostenlos|kostenlos[^\n]{0,20}sev ?desk|spare jetzt[^\n]{0,30}sev ?desk|[0-9]:[0-9][0-9] [^\n]{0,30}sev ?desk|sponsor[^\n]{0,10}sev ?desk');
SELECT year(pub_local) yr, count(*) desc_ad_videos FROM ad GROUP BY 1 ORDER BY 1;
SELECT count(*) desc_ad_videos, min(pub_local)::DATE first_day, max(pub_local)::DATE last_day FROM ad;
SELECT count(DISTINCT id) desc_or_spoken FROM (SELECT id FROM ad UNION SELECT d.video_id FROM _var r, _d d WHERE r.label NOT LIKE 'sevdesk%' AND regexp_matches(d.doc, r.re));
