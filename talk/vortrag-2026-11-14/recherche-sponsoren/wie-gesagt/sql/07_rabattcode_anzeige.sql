-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/07_rabattcode_anzeige.sql --limit 30
-- Two ad words in smart-home talk. Every transcript of the 39 channels, one lower-cased text per video.
-- (1) "Anzeige": ad sense = the window (6 words either side) also has Werbung/bezahlt/gesponsert/Sponsor/
--     Kooperation/Kennzeichnung; everything else is the display/readout sense ("die Anzeige zeigt 21 Grad").
-- (2) "Code": discount sense = Rabatt-/Gutscheincode, "mit dem Code", or Rabatt/Prozent/sparen/günstiger
--     within the window; everything else is program code, QR code, pairing code, YAML.
CREATE TEMP TABLE _d AS
SELECT s.video_id, v.key, string_agg(lower(s.text), ' ' ORDER BY s.idx) AS doc
FROM transcript_segments s JOIN v ON v.id = s.video_id GROUP BY ALL;
CREATE TEMP TABLE _an AS SELECT video_id, unnest(regexp_extract_all(doc, '(\S+ ){0,6}\S*anzeige\S*( \S+){0,6}')) AS m FROM _d;
CREATE TEMP TABLE _co AS SELECT video_id, unnest(regexp_extract_all(doc, '(\S+ ){0,6}\S*code\S*( \S+){0,6}')) AS m FROM _d;
-- @values
SELECT (SELECT count(*) FROM _an) AS anzeige_hits,
       (SELECT count(*) FROM _an WHERE regexp_matches(m, 'werbung|bezahlt|gesponsert|sponsor|kooperation|kennzeichn')) AS anzeige_ad_sense,
       (SELECT count(*) FROM _co) AS code_hits,
       (SELECT count(*) FROM _co WHERE regexp_matches(m, 'rabatt|gutschein|mit dem code|prozent|sparen|sparst|günstiger')) AS code_discount_sense,
       (SELECT count(*) FROM _co WHERE regexp_matches(m, 'yaml|jammel|qr|programm|quell|matter|pairing|kopier|einfüg|zeile')) AS code_tech_keywords,
       (SELECT sum(len(regexp_extract_all(doc, 'rabatt ?-?code'))) FROM _d) AS rabattcode_said,
       (SELECT count(*) FROM _d WHERE regexp_matches(doc, 'rabatt ?-?code')) AS rabattcode_videos;
-- @rows anzeige_ad_sense: read by eye
SELECT m FROM _an WHERE regexp_matches(m, 'werbung|bezahlt|gesponsert|sponsor|kooperation|kennzeichn') LIMIT 25;
-- @rows percent: "<n> Prozent" within 6 words of Rabatt/Code, most common numbers
WITH x AS (SELECT unnest(regexp_extract_all(doc, '(\d+|zehn|fünf|zwanzig|fünfzehn) ?(%|prozent)( \S+){0,6}')) AS m FROM _d)
SELECT regexp_extract(m, '^(\d+|zehn|fünf|zwanzig|fünfzehn)', 1) AS pct, count(*) AS n FROM x
WHERE regexp_matches(m, 'rabatt|code|sparen|sparst|günstiger') GROUP BY 1 ORDER BY n DESC LIMIT 8;
