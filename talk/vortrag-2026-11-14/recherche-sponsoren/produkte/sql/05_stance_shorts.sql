-- run: .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/produkte/sql/05_stance_shorts.sql --limit 80
-- method: LLM-Produkteinträge (analysis_llm_video.data.products) der 39 Kanäle, nur source "video" oder "both"
-- (also im Video selbst vorgekommen, nicht nur in den Kommentaren). stance ist die Lesart des Modells:
-- recommended / criticized / mentioned. Verglichen wird nur innerhalb von claude-haiku-5-5, weil die Modelle
-- sehr verschieden urteilen (DeepSeek empfiehlt öfter und kritisiert seltener). Lange Videos zusätzlich ohne
-- Livestreams/Premieren und ohne Videos über 60 Minuten, weil die fast alle an Haiku gingen.
-- Stand der LLM-Daten: Backfill vom 30.10.2026, neuere Uploads haben keine Analyse.
CREATE TEMP TABLE p AS
SELECT v.id, v.key, v.short, v.live, v.duration_s, v.published_at, a.model,
       u.p->>'source' AS src, u.p->>'stance' AS stance, u.p->>'category' AS cat
FROM analysis_llm_video a JOIN v ON v.id = a.video_id, LATERAL (SELECT unnest(a.data->'$.products[*]') AS p) u;
-- @values coverage
SELECT (SELECT count(*) FROM v) AS videos_39, (SELECT count(*) FROM v WHERE short) AS shorts_39,
       (SELECT count(*) FROM analysis_llm_video a JOIN v ON v.id = a.video_id WHERE a.model = 'claude-haiku-5-5') AS haiku_videos,
       (SELECT count(*) FROM analysis_llm_video a JOIN v ON v.id = a.video_id WHERE a.model = 'claude-haiku-5-5' AND v.short) AS haiku_shorts,
       (SELECT max(a.generated_at) FROM analysis_llm_video a JOIN v ON v.id = a.video_id) AS llm_last_generated;
-- @rows by model and format: share of product mentions per stance, and recommendations per criticism
SELECT model, CASE WHEN short THEN 'Short' ELSE 'lang' END AS format, count(DISTINCT id) AS videos, count(*) AS mentions,
       round(avg((stance = 'recommended')::INT), 3) AS rec, round(avg((stance = 'criticized')::INT), 3) AS crit,
       round(count(*) FILTER (WHERE stance = 'recommended') / nullif(count(*) FILTER (WHERE stance = 'criticized'), 0), 1) AS rec_per_crit
FROM p WHERE src IN ('video', 'both') GROUP BY 1, 2 ORDER BY 1, 2;
-- @rows haiku only, long videos without live and without > 60 min, against Shorts
SELECT CASE WHEN short THEN 'Short' ELSE 'lang, ohne Live und ohne > 60 min' END AS format, count(DISTINCT id) AS videos, count(*) AS mentions,
       round(avg((stance = 'recommended')::INT), 3) AS rec, round(avg((stance = 'criticized')::INT), 3) AS crit,
       round(count(*) FILTER (WHERE stance = 'recommended') / nullif(count(*) FILTER (WHERE stance = 'criticized'), 0), 1) AS rec_per_crit,
       round(avg(n_prod), 2) AS products_per_video
FROM (SELECT *, count(*) OVER (PARTITION BY id) AS n_prod FROM p WHERE src IN ('video', 'both') AND model = 'claude-haiku-5-5')
WHERE short OR (NOT live AND coalesce(duration_s, 0) <= 3600) GROUP BY 1 ORDER BY 1;
-- @rows haiku, per year since 2023 (Shorts exist in numbers since then)
SELECT year(published_at) AS y, CASE WHEN short THEN 'Short' ELSE 'lang' END AS format, count(DISTINCT id) AS videos,
       round(avg((stance = 'recommended')::INT), 3) AS rec, round(avg((stance = 'criticized')::INT), 3) AS crit,
       round(count(*) FILTER (WHERE stance = 'recommended') / nullif(count(*) FILTER (WHERE stance = 'criticized'), 0), 1) AS rec_per_crit
FROM p WHERE src IN ('video', 'both') AND model = 'claude-haiku-5-5' AND year(published_at) >= 2023
  AND (short OR (NOT live AND coalesce(duration_s, 0) <= 3600)) GROUP BY 1, 2 ORDER BY 1, 2;
-- @rows haiku, per video: share of videos with at least one criticised product, Shorts vs long with the same number of products
SELECT CASE WHEN short THEN 'Short' ELSE 'lang' END AS format, least(n_prod, 6) AS products_in_video, count(*) AS videos,
       round(avg(has_crit::INT), 3) AS share_with_criticism
FROM (SELECT id, short, count(*) AS n_prod, bool_or(stance = 'criticized') AS has_crit FROM p
      WHERE src IN ('video', 'both') AND model = 'claude-haiku-5-5' AND (short OR (NOT live AND coalesce(duration_s, 0) <= 3600)) GROUP BY 1, 2)
WHERE n_prod BETWEEN 1 AND 6 GROUP BY 1, 2 ORDER BY 2, 1;
-- @rows haiku Shorts per channel with at least 50 analysed Shorts: how many channels show the gap (no names on slides)
WITH c AS (SELECT key, short, count(DISTINCT id) AS videos, avg((stance = 'criticized')::INT) AS crit FROM p
           WHERE src IN ('video', 'both') AND model = 'claude-haiku-5-5' AND (short OR (NOT live AND coalesce(duration_s, 0) <= 3600)) GROUP BY 1, 2)
SELECT count(*) AS channels_with_both, count(*) FILTER (WHERE s.crit < l.crit) AS shorts_less_critical
FROM c s JOIN c l ON s.key = l.key AND s.short AND NOT l.short WHERE s.videos >= 50 AND l.videos >= 50;
