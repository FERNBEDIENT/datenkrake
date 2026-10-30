-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/03b_k03_reread.sql --limit 60
-- K03 break attempt: when were the old (pre-23.07.) descriptions re-read, and do the re-reads cover the adopting channels?
CREATE TEMP TABLE la_ch AS SELECT DISTINCT v.key FROM video_descriptions d JOIN v ON v.id = d.video_id WHERE regexp_matches(lower(d.description), 'link\.amazon/');
CREATE TEMP TABLE old AS
SELECT v.id, v.key, max(d.last_seen_at) AS last_seen,
       bool_or(regexp_matches(lower(d.description), 'amzn\.to/|amazon\.de/')) AS has_amz
FROM v JOIN video_descriptions d ON d.video_id = v.id
WHERE v.published_at < TIMESTAMP '2026-07-23' GROUP BY 1, 2 HAVING max(d.last_seen_at) >= TIMESTAMP '2026-07-24';
SELECT strftime(last_seen, '%Y-%m') AS last_seen_month, count(*) AS old_videos FROM old GROUP BY 1 ORDER BY 1;
SELECT (key IN (SELECT key FROM la_ch)) AS adopting_channel, count(DISTINCT key) AS channels, count(*) AS old_reread, sum(has_amz::INT) AS with_amazon_link
FROM old GROUP BY 1;
-- adopting channels with old re-read videos that carry an Amazon link (per channel)
SELECT key, count(*) AS old_reread_with_amazon FROM old WHERE has_amz AND key IN (SELECT key FROM la_ch) GROUP BY 1 ORDER BY 2 DESC;
