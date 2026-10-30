-- run: .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/produkte/sql/90_suche_modelle.sql --limit 200
-- method: Suche nach Kandidaten für 02/04 (keine Zahl daraus geht direkt auf eine Folie).
-- 1) Modellnummern-Tokens im aktuellen Titel (Buchstaben + Ziffern, "fp 2" wird zu "fp2"), Kanäle je Token, erster Kanal.
-- 2) Wortpaare in allen Titelversionen, die in mindestens 8 Kanälen vorkommen.
-- 3) Wortpaare, die mindestens 3 Kanäle innerhalb von 24 Stunden im Titel hatten (Sperrfrist-Starts).
-- 4) LLM-Produktnamen (source video/both), deren Name im Titel desselben Videos steht, Kanäle je Name.
CREATE TEMP TABLE _tw AS
SELECT DISTINCT v.key, v.id, v.published_at, w
FROM v, unnest(regexp_extract_all(regexp_replace(lower(nfc_normalize(v.title)), '([a-z]+) ([0-9]{1,4})( |$)', '\1\2\3', 'g'), '[a-z0-9äöüß-]+')) AS t(w)
WHERE regexp_matches(w, '[0-9]') AND regexp_matches(w, '[a-z]') AND length(w) >= 3;
-- @rows 1) model tokens in >= 4 channels, with the first channel
WITH f AS (SELECT w, key, min(published_at) AS t FROM _tw GROUP BY 1, 2),
q AS (SELECT *, row_number() OVER (PARTITION BY w ORDER BY t) AS rn, count(*) OVER (PARTITION BY w) AS nch FROM f)
SELECT w, nch, max(CASE WHEN rn = 1 THEN key END) AS ch1, max(CASE WHEN rn = 1 THEN t END)::DATE AS t1 FROM q WHERE nch >= 4 GROUP BY 1, 2 ORDER BY nch DESC, w;
CREATE TEMP TABLE _w AS
WITH t AS (SELECT v.id, v.key, v.published_at, regexp_extract_all(regexp_replace(lower(nfc_normalize(t.title)), '[^a-z0-9äöüß]+', ' ', 'g'), '[a-z0-9äöüß]+') AS ws
           FROM v JOIN (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) t ON t.video_id = v.id),
u AS (SELECT id, key, published_at, ws, generate_subscripts(ws, 1) AS i FROM t)
SELECT DISTINCT id, key, published_at, ws[i] || ' ' || ws[i + 1] AS g FROM u WHERE i < len(ws);
-- @rows 2) word pairs in >= 8 channels
SELECT g, count(DISTINCT key) AS chans, count(DISTINCT id) AS videos FROM _w GROUP BY 1 HAVING count(DISTINCT key) >= 8 ORDER BY chans DESC, g;
-- @rows 3) word pairs used by >= 3 channels within 24 hours
WITH cl AS (SELECT a.g, a.id, a.published_at, count(DISTINCT b.key) AS chans, list(DISTINCT b.key) AS ks
            FROM _w a JOIN _w b ON a.g = b.g AND b.published_at >= a.published_at AND b.published_at < a.published_at + INTERVAL 24 HOUR
            GROUP BY 1, 2, 3)
SELECT g, max(chans) AS max_chans_24h, arg_max(published_at, chans) AS t0, arg_max(ks, chans) AS channels FROM cl GROUP BY 1 HAVING max(chans) >= 3 ORDER BY max_chans_24h DESC, g;
-- @rows 4) LLM product names that stand in the title of their own video
WITH p AS (SELECT v.id, v.key, u.p->>'name' AS name, regexp_replace(lower(nfc_normalize(u.p->>'name')), '[^a-z0-9äöüß]', '', 'g') AS nn,
                  regexp_replace(lower(nfc_normalize(v.title)), '[^a-z0-9äöüß]', '', 'g') AS tn
           FROM analysis_llm_video a JOIN v ON v.id = a.video_id, LATERAL (SELECT unnest(a.data->'$.products[*]') AS p) u
           WHERE (u.p->>'source') IN ('video', 'both'))
SELECT nn, any_value(name) AS example, count(DISTINCT key) AS chans, count(DISTINCT id) AS videos FROM p
WHERE length(nn) >= 4 AND strpos(tn, nn) > 0 GROUP BY 1 HAVING count(DISTINCT key) >= 5 ORDER BY chans DESC, videos DESC;
