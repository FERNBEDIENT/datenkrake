-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k12_harmony.sql --limit 250
-- K12: (1) every title version of the 39 about Harmony or a universal remote, to read by hand;
-- (2) the LLM "discontinued" marks, per family, all models and claude-haiku-5-5 alone.
CREATE TEMP TABLE tt AS
SELECT DISTINCT v.id, v.key, v.short, v.pub_local, t.title
FROM v JOIN (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) t ON t.video_id = v.id;
SELECT strftime(pub_local, '%Y-%m-%d') AS pub_day, key, short, id, left(title, 110) AS title FROM tt
WHERE regexp_matches(lower(title), 'harmony|universal ?(remote|fernbedienung)|universalfernbedienung|fernbedienung|remote two|remote 3|unfolded|sofabaton|sofa baton|haptique|astrion|broadlink|\bir[- ]?(blaster|hub|sender)')
ORDER BY pub_local, key;
-- descriptions/transcripts are not used; the same in the current titles only, after 14.04.2021
SELECT count(*) titles, count(DISTINCT key) chans FROM v
WHERE regexp_matches(lower(title), 'harmony|universal ?remote|universalfernbedienung|remote two|remote 3|sofabaton|haptique|astrion')
  AND published_at > TIMESTAMP '2021-04-15';
-- LLM: products with status discontinued (source video/both)
CREATE TEMP TABLE p AS
SELECT v.id, v.key, a.model, lower(coalesce(u.p->>'brand', '') || ' ' || coalesce(u.p->>'name', '')) AS bn, u.p->>'status' AS status
FROM analysis_llm_video a JOIN v ON v.id = a.video_id, LATERAL (SELECT unnest(a.data->'$.products[*]') AS p) u
WHERE (u.p->>'source') IN ('video', 'both');
SELECT 'harmony' fam, model, count(DISTINCT key) chans, count(DISTINCT id) videos FROM p WHERE status='discontinued' AND bn LIKE '%harmony%' GROUP BY ALL
UNION ALL SELECT 'google/nest', model, count(DISTINCT key), count(DISTINCT id) FROM p WHERE status='discontinued' AND regexp_matches(bn, 'google|nest') GROUP BY ALL
UNION ALL SELECT 'harmony', 'ALL', count(DISTINCT key), count(DISTINCT id) FROM p WHERE status='discontinued' AND bn LIKE '%harmony%'
UNION ALL SELECT 'google/nest', 'ALL', count(DISTINCT key), count(DISTINCT id) FROM p WHERE status='discontinued' AND regexp_matches(bn, 'google|nest')
ORDER BY 1, 2;
-- what the Google/Nest discontinued entries actually are, and every other name marked discontinued on >= 4 channels
SELECT bn, count(DISTINCT key) chans, count(DISTINCT id) videos FROM p WHERE status='discontinued' AND regexp_matches(bn, 'google|nest') GROUP BY 1 ORDER BY 2 DESC, 3 DESC LIMIT 25;
SELECT bn, count(DISTINCT key) chans, count(DISTINCT id) videos FROM p WHERE status='discontinued' GROUP BY 1 HAVING count(DISTINCT key) >= 3 ORDER BY 2 DESC, 3 DESC;
-- harmony discontinued, video list
SELECT p.key, strftime(v.pub_local, '%Y-%m-%d') AS pub_day, p.model, p.bn, left(v.title, 80) title FROM p JOIN v ON v.id=p.id WHERE status='discontinued' AND bn LIKE '%harmony%' ORDER BY v.pub_local;
-- all harmony mentions by the LLM (any status), channels
SELECT count(DISTINCT key) chans, count(DISTINCT id) videos FROM p WHERE bn LIKE '%harmony%';
