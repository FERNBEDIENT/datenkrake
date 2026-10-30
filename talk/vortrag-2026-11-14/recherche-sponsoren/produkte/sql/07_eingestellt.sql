-- run: .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/produkte/sql/07_eingestellt.sql --limit 80
-- method: LLM-Produkteinträge mit status "discontinued" (source video/both), alle Modelle, 39 Kanäle. Namen werden
-- zu Familien zusammengefasst (Regex auf brand + name, Liste unten); gezählt werden Kanäle und Videos.
-- Deterministisch dazu: Titel mit "Harmony" und Titel über Universalfernbedienungen nach dem Aus der Harmony
-- (smartrevs Titel vom 14.04.2021 als Stichtag).
CREATE TEMP TABLE p AS
SELECT v.id, v.key, v.short, v.published_at, a.model, lower(coalesce(u.p->>'brand', '') || ' ' || coalesce(u.p->>'name', '')) AS bn,
       u.p->>'stance' AS stance, u.p->>'status' AS status
FROM analysis_llm_video a JOIN v ON v.id = a.video_id, LATERAL (SELECT unnest(a.data->'$.products[*]') AS p) u
WHERE (u.p->>'source') IN ('video', 'both');
-- @values share of discontinued per model
SELECT model, count(*) AS mentions, count(*) FILTER (WHERE status = 'discontinued') AS discontinued,
       round(100.0 * avg((status = 'discontinued')::INT), 2) AS pct FROM p GROUP BY 1 ORDER BY 1;
CREATE TEMP TABLE _fam(fam VARCHAR, re VARCHAR);
INSERT INTO _fam VALUES ('Logitech Harmony', 'harmony'), ('Home Assistant Yellow/Blue', 'assistant (yellow|blue)|nabu casa (yellow|blue)'),
 ('Osram Lightify', 'lightify'), ('Livisi / innogy', 'livisi|innogy'), ('Gigaset Smart Home', 'gigaset'), ('Conrad Connect', 'conrad connect'),
 ('Shelly Gen1 (1, 2, 2.5, Motion)', 'shelly (shelly )?(1|2|2\.5|motion)( |$|\()'), ('Apple Watch (alte Serien)', 'apple watch series [0-6]'),
 ('Amazon Echo (alte Generationen)', 'echo (plus|dot [1-4]|show 5|spot|input|connect)'), ('Homematic CCU2', 'ccu ?2'), ('TI CC2531', 'cc2531'),
 ('Google / Nest', 'google|nest'), ('Philips Hue Bridge v1', 'bridge (v1|1)'), ('IKEA Tradfri Gateway', 'tr[aå]dfri gateway');
-- @rows families: channels and videos with a discontinued mark
SELECT f.fam, count(DISTINCT p.key) AS chans, count(DISTINCT p.id) AS videos, min(p.published_at)::DATE AS first_day, max(p.published_at)::DATE AS last_day,
       list(DISTINCT p.key) AS channels
FROM _fam f JOIN p ON regexp_matches(p.bn, f.re) WHERE p.status = 'discontinued' GROUP BY 1 ORDER BY chans DESC, videos DESC;
-- @rows unclustered: top names marked discontinued in >= 2 channels
SELECT bn, count(DISTINCT key) AS chans, count(DISTINCT id) AS videos FROM p WHERE status = 'discontinued'
GROUP BY 1 HAVING count(DISTINCT key) >= 2 ORDER BY chans DESC, videos DESC;
-- @rows Harmony: recommended before, discontinued after (LLM), per year
SELECT year(published_at) AS y, count(DISTINCT id) AS videos, count(DISTINCT key) AS chans,
       count(*) FILTER (WHERE stance = 'recommended') AS rec, count(*) FILTER (WHERE status = 'discontinued') AS disc
FROM p WHERE bn LIKE '%harmony%' GROUP BY 1 ORDER BY 1;
-- @rows Harmony and its successors in titles (deterministic)
SELECT strftime(berlin(published_at), '%Y-%m-%d') AS day, key, short, title FROM v
WHERE regexp_matches(lower(title), 'harmony|universal ?remote|universalfernbedienung|remote two|remote 3|sofabaton|haptique|astrion')
ORDER BY published_at;
-- @values successor titles after the Harmony shutdown news (2021-04-14)
SELECT count(*) AS titles, count(DISTINCT key) AS chans FROM v
WHERE regexp_matches(lower(title), 'harmony|universal ?remote|universalfernbedienung|remote two|remote 3|sofabaton|haptique|astrion')
  AND published_at > TIMESTAMP '2021-04-15';
