-- run: .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/produkte/sql/06_alexa.sql --limit 80
-- method: Deterministisch: Anteil langer Videos je Jahr (aktueller Titel), in deren Titel "Alexa" oder "Echo" als
-- Wort steht, dazu "Home Assistant" zum Vergleich. Titel, die von Alexa weg wollen (ohne/statt/Alternative/
-- ersetzen/Tschüss/Geschichte), als Liste. LLM: stance der Alexa-/Echo-Produkteinträge (Name enthält alexa
-- oder echo, source video/both) je Zeitraum, nur claude-haiku-5-5, nur lange Videos ohne Live und <= 60 min.
CREATE TEMP TABLE _t AS
SELECT v.id, v.key, v.short, v.live, v.duration_s, v.published_at, v.title,
       ' ' || regexp_replace(lower(nfc_normalize(v.title)), '[^a-z0-9äöüß]+', ' ', 'g') || ' ' AS t
FROM v;
-- @rows title share per year, long videos
SELECT year(published_at) AS y, count(*) AS videos,
       count(*) FILTER (WHERE regexp_matches(t, ' alexa | echo ')) AS alexa_titles,
       round(100.0 * avg(regexp_matches(t, ' alexa | echo ')::INT), 2) AS alexa_pct,
       count(DISTINCT key) FILTER (WHERE regexp_matches(t, ' alexa | echo ')) AS alexa_chans,
       round(100.0 * avg(regexp_matches(t, ' home ?assistant ')::INT), 2) AS ha_pct
FROM _t WHERE NOT short AND year(published_at) >= 2016 GROUP BY 1 ORDER BY 1;
-- @rows titles that leave Alexa
SELECT strftime(berlin(published_at), '%Y-%m-%d') AS day, key, short, title FROM _t
WHERE regexp_matches(t, ' alexa | echo ') AND regexp_matches(t, ' ohne amazon | statt | alternative | ersetzen | tschüss | geschichte | teurer ')
  AND published_at >= TIMESTAMP '2024-01-01' ORDER BY published_at;
CREATE TEMP TABLE p AS
SELECT v.id, v.published_at, u.p->>'stance' AS stance
FROM analysis_llm_video a JOIN v ON v.id = a.video_id, LATERAL (SELECT unnest(a.data->'$.products[*]') AS p) u
WHERE a.model = 'claude-haiku-5-5' AND NOT v.short AND NOT v.live AND coalesce(v.duration_s, 0) <= 3600
  AND (u.p->>'source') IN ('video', 'both') AND regexp_matches(lower(u.p->>'name'), '(^|[^a-z])(alexa|echo)([^a-z]|$)');
-- @rows LLM stance on Alexa/Echo, Haiku 5.5 only
SELECT CASE WHEN year(published_at) <= 2018 THEN '2016-2018' WHEN year(published_at) <= 2021 THEN '2019-2021'
            WHEN year(published_at) <= 2024 THEN '2022-2024' ELSE '2025-2026' END AS period,
       count(DISTINCT id) AS videos, count(*) AS mentions,
       round(avg((stance = 'recommended')::INT), 3) AS rec, round(avg((stance = 'criticized')::INT), 3) AS crit
FROM p WHERE year(published_at) >= 2016 GROUP BY 1 ORDER BY 1;
