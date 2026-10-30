-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/04_k04_shops.sql --limit 80
-- K04: Amazon vs. the next shop in the current description of each video of the 39.
-- Current description = the version with the latest last_seen_at.
CREATE TEMP TABLE cur AS
SELECT DISTINCT ON (d.video_id) d.video_id, v.key, v.short, d.description
FROM video_descriptions d JOIN v ON v.id = d.video_id
ORDER BY d.video_id, d.last_seen_at DESC;
-- all link hosts per description (scheme required; www. stripped)
CREATE TEMP TABLE hosts AS
SELECT DISTINCT video_id, key, short, regexp_replace(lower(regexp_extract(u, '^https?://([^/?#\s]+)', 1)), '^www\.', '') AS host
FROM (SELECT video_id, key, short, unnest(regexp_extract_all(description, 'https?://[^\s<>"'')\]]+')) AS u FROM cur);
SELECT count(*) AS videos_with_description, sum((NOT short)::INT) AS long_videos, count(DISTINCT key) AS channels FROM cur;
-- Amazon by domain only (scheme-less mentions like "amzn.to/xyz" counted too, via a text match)
CREATE TEMP TABLE amz AS
SELECT video_id, key, short,
  regexp_matches(lower(description), '(https?://)?(www\.)?(amzn\.(to|eu)|amazon\.(de|com|co\.uk|fr|it|es|nl|at)|link\.amazon|amzlink\.to|amazon\.flotomation\.com)/') AS amazon,
  regexp_matches(lower(description), '(https?://)?([a-z0-9-]+\.)?(aliexpress\.(com|de|us)|s\.click\.aliexpress\.com|a\.aliexpress\.com)/?') AS ali
FROM cur;
SELECT count(*) AS videos, sum(amazon::INT) AS amazon, round(100.0*avg(amazon::INT),1) AS amazon_pct,
       sum(ali::INT) AS aliexpress, round(100.0*avg(ali::INT),2) AS ali_pct, round(sum(amazon::INT)*1.0/sum(ali::INT),1) AS ratio,
       count(DISTINCT key) FILTER (WHERE amazon) AS amazon_channels, count(DISTINCT key) FILTER (WHERE ali) AS ali_channels
FROM amz;
SELECT short, count(*) AS videos, sum(amazon::INT) AS amazon, round(100.0*avg(amazon::INT),1) AS amazon_pct, sum(ali::INT) AS ali FROM amz GROUP BY 1;
-- channel-balanced: per channel share of descriptions with an Amazon link
SELECT round(100*median(p),1) AS median_channel_pct, round(100*avg(p),1) AS mean_channel_pct, count(*) FILTER (WHERE p >= 0.5) AS channels_over_half, count(*) AS channels FROM (
  SELECT key, avg(amazon::INT) AS p FROM amz GROUP BY 1);
-- biggest channel by number of Amazon descriptions, and the share without it
SELECT key, count(*) AS videos, sum(amazon::INT) AS amazon FROM amz GROUP BY 1 ORDER BY 3 DESC LIMIT 5;
SELECT round(100.0*avg(amazon::INT),1) AS amazon_pct_without_top FROM amz WHERE key <> (SELECT key FROM amz GROUP BY 1 ORDER BY sum(amazon::INT) DESC LIMIT 1);
-- top hosts by number of descriptions (to see what is second after Amazon among shops)
SELECT host, count(DISTINCT video_id) AS descriptions, count(DISTINCT key) AS channels FROM hosts GROUP BY 1 ORDER BY 2 DESC LIMIT 70;
