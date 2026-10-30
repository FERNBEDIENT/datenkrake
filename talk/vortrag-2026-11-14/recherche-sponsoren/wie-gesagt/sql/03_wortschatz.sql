-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/03_wortschatz.sql --limit 60
-- The money vocabulary as spoken: every transcript of the 39 channels (auto and manual captions, Shorts
-- included), one lower-cased text per video so phrases across caption lines count. mentions = regex hits,
-- videos = videos with at least one hit. All senses counted ("Werbung" also means ads on TV, "Partner" also
-- a life partner); the loan sense of "zur Verfügung gestellt" is estimated separately below.
CREATE TEMP TABLE _d AS
SELECT s.video_id, v.key, year(v.pub_local) AS yr, v.short, string_agg(lower(s.text), ' ' ORDER BY s.idx) AS doc
FROM transcript_segments s JOIN v ON v.id = s.video_id GROUP BY ALL;
CREATE TEMP TABLE _p(id VARCHAR, re VARCHAR);
INSERT INTO _p VALUES
 ('zur Verfügung gestellt', 'zur verfügung gestellt'),
 ('Werbung (Wortteil)', 'werbung'),
 ('Sponsor/Sponser (Wortteil)', 'spons[oe]r'),
 ('gesponsert', 'gesponsert|gesponsort'),
 ('Kooperation', 'kooperation'),
 ('Affiliate', 'affiliate'),
 ('Provision', 'provision'),
 ('Rabattcode', 'rabatt ?-?code'),
 ('Gutscheincode', 'gutschein ?-?code'),
 ('Werbepartner', 'werbepartner'),
 ('Produktplatzierung', 'produkt ?platzierung|product placement'),
 ('Anzeige (Wortteil)', 'anzeige'),
 ('unbezahlt', 'unbezahlt'),
 ('Dauerwerbesendung', 'dauerwerbesendung');
-- @rows terms
SELECT p.id AS term, sum(len(regexp_extract_all(d.doc, p.re))) AS mentions,
       count(*) FILTER (WHERE regexp_matches(d.doc, p.re)) AS videos,
       count(DISTINCT d.key) FILTER (WHERE regexp_matches(d.doc, p.re)) AS channels
FROM _p p, _d d GROUP BY 1 ORDER BY videos DESC;
-- "zur Verfügung gestellt/stellen" with up to 12 words before and 4 after. Loan sense = the window names
-- the speaker (mir/uns), the maker, a test, a sample or a thank-you, and no technical word (entity,
-- integration, data, sensor ...). A reservoir sample of 30 loan-sense hits read by eye: 27 were device loans
-- (see CANDIDATES.md); the 346 hits with neither kind of keyword hold a few more loans, so this is a floor.
CREATE TEMP TABLE _m AS
SELECT video_id, key, unnest(regexp_extract_all(doc, '(\S+ ){0,12}zur verfügung (gestellt|stellen|stellt|gestellten)( \S+){0,4}')) AS m FROM _d;
CREATE TEMP TABLE _k AS
SELECT *, regexp_matches(m, '\b(mir|uns|bekommen|bekam|hersteller|kostenlos|freundlicherweise|dankenswerterweise|netterweise|bedanken|dank|danke|sample|testgerät|leihgabe|test|video|zum testen)\b')
          AND NOT regexp_matches(m, '\b(entität|entitäten|integration|api|daten|werte|sensor|sensoren|update|updates|firmware|funktion|funktionen|strom|energie|leistung|informationen|attribut|attribute|parameter|server|dienst|befehl|befehle|software)\b') AS loan
FROM _m;
-- @values loan
SELECT count(*) AS hits_all, count(*) FILTER (WHERE loan) AS hits_loan,
       count(DISTINCT video_id) FILTER (WHERE loan) AS videos_loan,
       count(DISTINCT key) FILTER (WHERE loan) AS channels_loan,
       (SELECT count(*) FROM _d) AS transcribed_videos,
       (SELECT count(*) FROM _d WHERE NOT short) AS transcribed_long,
       count(DISTINCT video_id) FILTER (WHERE loan AND video_id IN (SELECT video_id FROM _d WHERE NOT short)) AS videos_loan_long
FROM _k;
-- @rows loan_sample (seed fixed, read by eye)
SELECT m FROM (SELECT * FROM _k WHERE loan) USING SAMPLE 30 ROWS (reservoir, 5);
-- @rows thanks_formula: "... bedanken, die haben mir (für den Test) nämlich ..." per channel
SELECT key, count(*) AS videos
FROM _d WHERE regexp_matches(doc, 'bedanken\W+die haben (mir|uns|wir) (\S+ ){0,4}nämlich')
GROUP BY 1 ORDER BY 2 DESC, 1;
