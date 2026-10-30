-- run: .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/produkte/sql/91_dead_ends.sql --limit 60
-- method: Abfragen hinter dead_ends.md.
CREATE TEMP TABLE p AS
SELECT v.id, v.key, v.short, v.published_at, a.model, u.p->>'category' AS cat, u.p->>'source' AS src, u.p->>'stance' AS stance,
       TRY_CAST(replace(u.p->>'priceEur', ',', '.') AS DOUBLE) AS price
FROM analysis_llm_video a JOIN v ON v.id = a.video_id, LATERAL (SELECT unnest(a.data->'$.products[*]') AS p) u;
-- @values A) how many product mentions carry a price at all
SELECT count(*) AS mentions, count(*) FILTER (WHERE price > 0) AS priced, round(100.0 * count(*) FILTER (WHERE price > 0) / count(*), 1) AS pct
FROM p WHERE src IN ('video', 'both');
-- @rows B) LLM vacuum price by year (all models; Haiku only in the second block)
SELECT year(published_at) AS y, count(*) AS n, median(price) AS med FROM p WHERE src IN ('video', 'both') AND cat = 'vacuum' AND price >= 100 GROUP BY 1 ORDER BY 1;
SELECT year(published_at) AS y, count(*) AS n, median(price) AS med FROM p WHERE src IN ('video', 'both') AND cat = 'vacuum' AND price >= 100 AND model = 'claude-haiku-5-5' GROUP BY 1 ORDER BY 1;
-- @rows C) Harmony in transcripts per year (too few hits)
CREATE TEMP TABLE _seg AS SELECT s.video_id FROM transcript_segments s JOIN v ON v.id = s.video_id WHERE lower(s.text) LIKE '%harmony%';
SELECT year(v.published_at) AS y, count(DISTINCT v.id) AS videos, count(DISTINCT v.key) AS chans FROM _seg JOIN v ON v.id = _seg.video_id GROUP BY 1 ORDER BY 1;
-- @rows D) stance by brand, Haiku 5.5, brands with >= 80 mentions (not usable: would rank brands by criticism)
SELECT lower(p2.brand) AS brand, count(*) AS n, round(avg((p2.stance = 'criticized')::INT), 3) AS crit
FROM (SELECT v.key, a.model, u.p->>'brand' AS brand, u.p->>'stance' AS stance, u.p->>'source' AS src
      FROM analysis_llm_video a JOIN v ON v.id = a.video_id, LATERAL (SELECT unnest(a.data->'$.products[*]') AS p) u) p2
WHERE p2.src IN ('video', 'both') AND p2.model = 'claude-haiku-5-5' GROUP BY 1 HAVING count(*) >= 80 ORDER BY crit DESC LIMIT 10;
-- @rows E) spoken euro amounts in robot vacuum videos (long videos with a vacuum brand in the title, mowers excluded)
CREATE TEMP TABLE _vac AS SELECT id, key, published_at FROM v WHERE NOT short
  AND regexp_matches(lower(title), 'saugroboter|saug-? ?wischroboter|roborock|dreame|ecovacs|deebot|mova|narwal|roomba|irobot|switchbot k10|switchbot s10|saros|qrevo')
  AND NOT regexp_matches(lower(title), 'mähroboter|mäher|lawn|goat|a1 pro|a2 |a3 |rockmow|luba|yuka|mammotion|navimow|fenster|pool');
CREATE TEMP TABLE _eur AS
SELECT s.video_id, TRY_CAST(replace(regexp_extract(lower(s.text), '([0-9][0-9.]{2,5})\s?(euro|€)', 1), '.', '') AS INTEGER) AS eur
FROM transcript_segments s JOIN _vac ON _vac.id = s.video_id WHERE regexp_matches(lower(s.text), '[0-9][0-9.]{2,5}\s?(euro|€)');
SELECT year(_vac.published_at) AS y, count(DISTINCT _vac.id) AS vids, count(DISTINCT e.video_id) AS vids_with_eur, median(e.mx) AS median_of_max
FROM _vac LEFT JOIN (SELECT video_id, max(eur) AS mx FROM _eur WHERE eur BETWEEN 100 AND 3000 GROUP BY 1) e ON e.video_id = _vac.id
GROUP BY 1 ORDER BY 1;
