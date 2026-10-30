-- run: .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/produkte/sql/08_preise.sql --limit 80
-- method: Gesprochene Preise aus den Transkripten (automatische Untertitel). Treffer = Segment mit "U200"/"U 200"
-- bzw. "FP2"/"FP 2", dazu das Segment davor und zwei danach als Kontext; daraus alle Beträge "<Zahl> €/Euro".
-- U200: nur Kontexte ohne "lite", Beträge 100 bis 300 €; FP2: Beträge 20 bis 120 €, ohne Kontexte mit FP300/FP400.
-- Jede Zeile ist von Hand gegengelesen (Spalte ctx); Beträge, die zu einem anderen Gerät gehören, stehen in
-- CANDIDATES.md als ausgeschlossen. Dazu die Preis-Leiter aus den Titeln (Betrag mit € oder Euro im aktuellen Titel).
CREATE TEMP TABLE _s AS
SELECT s.video_id, s.idx FROM transcript_segments s JOIN v ON v.id = s.video_id
WHERE regexp_matches(lower(s.text), 'u ?200|fp ?2([^0-9]|$)');
CREATE TEMP TABLE _ctx AS
SELECT h.video_id, h.idx, string_agg(s.text, ' ' ORDER BY s.idx) AS ctx
FROM _s h JOIN transcript_segments s ON s.video_id = h.video_id AND s.idx BETWEEN h.idx - 1 AND h.idx + 2 GROUP BY 1, 2;
CREATE TEMP TABLE _pr AS
SELECT c.video_id, c.idx, c.ctx, CASE WHEN regexp_matches(lower(c.ctx), 'u ?200') THEN 'U200' ELSE 'FP2' END AS prod,
       TRY_CAST(replace(replace(m, '.', ''), ',', '.') AS DOUBLE) AS eur
FROM _ctx c, unnest(regexp_extract_all(lower(c.ctx), '([0-9][0-9.,]*) ?(?:euro|€)', 1)) AS t(m);
-- @rows Aqara U200 spoken prices
SELECT DISTINCT strftime(berlin(v.published_at), '%Y-%m-%d') AS day, v.key, p.eur, left(p.ctx, 140) AS ctx
FROM _pr p JOIN v ON v.id = p.video_id
WHERE p.prod = 'U200' AND p.eur BETWEEN 100 AND 300 AND NOT regexp_matches(lower(p.ctx), 'lite') AND regexp_matches(lower(p.ctx), 'u ?200')
ORDER BY day, v.key, p.eur;
-- @rows Aqara FP2 spoken prices
SELECT DISTINCT strftime(berlin(v.published_at), '%Y-%m-%d') AS day, v.key, p.eur, left(p.ctx, 140) AS ctx
FROM _pr p JOIN v ON v.id = p.video_id
WHERE p.prod = 'FP2' AND p.eur BETWEEN 20 AND 120 AND NOT regexp_matches(lower(p.ctx), 'fp ?300|fp ?400')
ORDER BY day, v.key, p.eur;
-- @rows title price ladder: every euro amount in a current title
CREATE TEMP TABLE _tp AS
SELECT v.id, v.key, v.short, v.published_at, v.title, m AS hit,
       TRY_CAST(replace(replace(regexp_extract(m, '[0-9][0-9.,]*'), '.', ''), ',', '.') AS DOUBLE) AS eur
FROM v, unnest(regexp_extract_all(lower(v.title), '[0-9][0-9.,]*\s?(?:€|euro|eur)(?:[^a-zäöü]|$)')) AS t(m);
SELECT eur, key, short, strftime(berlin(published_at), '%Y-%m-%d') AS day, title FROM _tp
WHERE eur IS NOT NULL ORDER BY eur DESC LIMIT 15;
-- @rows cheapest
SELECT eur, key, short, strftime(berlin(published_at), '%Y-%m-%d') AS day, title FROM _tp
WHERE eur IS NOT NULL ORDER BY eur ASC LIMIT 15;
-- @rows titles with a price, per year (share of all uploads) and the channel that drives 2026
SELECT year(v.published_at) AS y, count(*) AS videos, count(DISTINCT _tp.id) AS priced,
       round(100.0 * count(DISTINCT _tp.id) / count(*), 2) AS pct,
       count(DISTINCT _tp.id) FILTER (WHERE _tp.key = 'smarthomeassistent') AS priced_smarthomeassistent
FROM v LEFT JOIN (SELECT DISTINCT id, key FROM _tp) _tp ON _tp.id = v.id WHERE year(v.published_at) >= 2019 GROUP BY 1 ORDER BY 1;
-- @values
SELECT count(DISTINCT id) AS priced_titles, count(DISTINCT key) AS chans FROM _tp;
