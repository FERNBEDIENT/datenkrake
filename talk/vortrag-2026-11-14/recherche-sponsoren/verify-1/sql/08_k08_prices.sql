-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/08_k08_prices.sql --limit 120
-- K08: spoken prices of the Aqara U200 and the Aqara FP2. Own search: segment mentions the product
-- (u200 / u 200 / u2 hundert; fp2 / fp 2 / f p 2), context = 2 segments before and 4 after; list every
-- context that has a number between 20 and 300 so each can be read by hand. Plus the description lines.
CREATE TEMP TABLE s0 AS
SELECT s.video_id, s.idx, CASE WHEN regexp_matches(lower(s.text), 'u ?200|u2 ?hundert') THEN 'U200' ELSE 'FP2' END AS prod
FROM transcript_segments s JOIN v ON v.id = s.video_id
WHERE regexp_matches(lower(s.text), 'u ?200|u2 ?hundert|\bf ?p ?2\b|fp ?zwei');
CREATE TEMP TABLE cx AS
SELECT h.video_id, h.prod, min(h.idx) AS idx, string_agg(DISTINCT s.text, ' ') AS ctx0,
       (SELECT string_agg(t.text, ' ' ORDER BY t.idx) FROM transcript_segments t WHERE t.video_id = h.video_id AND t.idx BETWEEN min(h.idx) - 2 AND min(h.idx) + 4) AS ctx
FROM s0 h JOIN transcript_segments s ON s.video_id = h.video_id AND s.idx = h.idx GROUP BY h.video_id, h.prod, h.idx;
-- every product mention whose context has a euro amount, by product and date
SELECT c.prod, v.pub_local::DATE AS day, v.key, v.id, round(c.idx) AS seg,
       regexp_extract_all(lower(c.ctx), '\d+[.,]?\d* ?(€|euro)') AS amounts, strip_accents(c.ctx) AS ctx
FROM cx c JOIN v ON v.id = c.video_id
WHERE regexp_matches(lower(c.ctx), '\d+[.,]?\d* ?(€|euro)')
  AND v.pub_local >= TIMESTAMP '2023-09-01'
ORDER BY c.prod DESC, day, v.key, c.idx;
-- titles of the videos that carry the named prices
SELECT v.pub_local::DATE AS day, v.key, v.id, strip_accents(v.title) AS title FROM v
WHERE v.id IN (SELECT DISTINCT video_id FROM cx) AND v.key IN ('technik_inside','t_flow','simon42','smarthomeassistent','smartrev') AND v.pub_local >= TIMESTAMP '2023-09-01'
ORDER BY 1;
-- written prices for the two products in description lines of the 39 (any version), with dates
SELECT v.pub_local::DATE AS day, v.key, v.id, strip_accents(trim(l)) AS line
FROM video_descriptions d JOIN v ON v.id = d.video_id, unnest(string_split(d.description, chr(10))) AS t(l)
WHERE regexp_matches(lower(l), 'u200|fp2') AND regexp_matches(l, '\d+[.,]\d\d ?€|€ ?\d+|\d+ ?€|\d+ ?euro')
GROUP BY ALL ORDER BY 1 LIMIT 60;
