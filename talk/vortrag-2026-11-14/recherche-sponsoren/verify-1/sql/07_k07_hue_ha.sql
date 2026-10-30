-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/07_k07_hue_ha.sql --limit 60
-- K07: price/purchase talk (intents.purchaseIntent) and how-to questions (intents.howToQuestion) in the comments
-- under videos with "Hue" / "Home Assistant" in the title, compared within the same channel. No LLM.
CREATE TEMP TABLE cv AS
SELECT v.id, v.key, v.title, v.pub_local, (c.data->>'commentCount')::BIGINT AS n,
       (c.data->'intents'->>'purchaseIntent')::BIGINT AS buy, (c.data->'intents'->>'howToQuestion')::BIGINT AS howto,
       regexp_matches(lower(v.title), '\bhue\b') AS hue, regexp_matches(lower(v.title), 'home ?assistant') AS ha
FROM analysis_comments_video c JOIN v ON v.id = c.video_id
WHERE NOT v.short AND (c.data->>'commentCount')::BIGINT > 0;
-- base and JSON keys present
SELECT count(*) AS videos, count(DISTINCT key) AS channels, sum(n) AS comments, round(100.0*sum(buy)/sum(n),2) AS buy_per_100, round(100.0*sum(howto)/sum(n),2) AS howto_per_100,
       min(pub_local)::DATE AS first_pub, max(pub_local)::DATE AS last_pub FROM cv;
-- channel rates excluding the topic videos themselves (leave-topic-out baseline), then pooled obs/exp
CREATE TEMP TABLE r AS
SELECT key,
  sum(buy) FILTER (WHERE NOT hue)::DOUBLE / sum(n) FILTER (WHERE NOT hue) AS buy_nohue, sum(howto) FILTER (WHERE NOT hue)::DOUBLE / sum(n) FILTER (WHERE NOT hue) AS how_nohue,
  sum(buy) FILTER (WHERE NOT ha)::DOUBLE / sum(n) FILTER (WHERE NOT ha) AS buy_noha, sum(howto) FILTER (WHERE NOT ha)::DOUBLE / sum(n) FILTER (WHERE NOT ha) AS how_noha,
  sum(buy)::DOUBLE / sum(n) AS buy_all, sum(howto)::DOUBLE / sum(n) AS how_all
FROM cv GROUP BY 1;
SELECT 'hue' AS topic, count(*) AS videos, count(DISTINCT key) AS channels, sum(n) AS comments, sum(buy) AS buy_hits,
  round(100.0*sum(buy)/sum(n),2) AS buy_per_100, round(sum(buy)/sum(n*buy_all),2) AS buy_ratio_vs_channel, round(sum(buy)/sum(n*buy_nohue),2) AS buy_ratio_vs_rest_of_channel,
  round(sum(howto)/sum(n*how_all),2) AS how_ratio_vs_channel, round(sum(howto)/sum(n*how_nohue),2) AS how_ratio_vs_rest
FROM cv JOIN r USING (key) WHERE hue
UNION ALL
SELECT 'home assistant', count(*), count(DISTINCT key), sum(n), sum(buy),
  round(100.0*sum(buy)/sum(n),2), round(sum(buy)/sum(n*buy_all),2), round(sum(buy)/sum(n*buy_noha),2),
  round(sum(howto)/sum(n*how_all),2), round(sum(howto)/sum(n*how_noha),2)
FROM cv JOIN r USING (key) WHERE ha;
-- per channel for Hue: comments, hits, own-channel ratio
SELECT key, count(*) AS videos, sum(n) AS comments, sum(buy) AS buy_hits, round(sum(buy)/sum(n*buy_nohue),2) AS ratio_vs_rest, round(sum(howto)/sum(n*how_nohue),2) AS how_ratio
FROM cv JOIN r USING (key) WHERE hue GROUP BY 1 ORDER BY 3 DESC;
-- Hue without the top channel, without the top video, and video-level median of per-video ratio
WITH h AS (SELECT cv.*, buy_nohue, how_nohue FROM cv JOIN r USING (key) WHERE hue),
tc AS (SELECT key FROM h GROUP BY 1 ORDER BY sum(n) DESC LIMIT 1),
tv AS (SELECT id FROM h ORDER BY buy DESC LIMIT 1)
SELECT round(sum(buy) FILTER (WHERE key NOT IN (SELECT key FROM tc)) / sum(n*buy_nohue) FILTER (WHERE key NOT IN (SELECT key FROM tc)),2) AS without_top_channel,
       sum(buy) FILTER (WHERE key NOT IN (SELECT key FROM tc)) AS hits_without_top_channel,
       sum(n) FILTER (WHERE key NOT IN (SELECT key FROM tc)) AS comments_without_top_channel,
       round(sum(buy) FILTER (WHERE id NOT IN (SELECT id FROM tv)) / sum(n*buy_nohue) FILTER (WHERE id NOT IN (SELECT id FROM tv)),2) AS without_top_video,
       round(sum(buy) FILTER (WHERE key NOT IN (SELECT key FROM tc) AND id NOT IN (SELECT id FROM tv)) / sum(n*buy_nohue) FILTER (WHERE key NOT IN (SELECT key FROM tc) AND id NOT IN (SELECT id FROM tv)),2) AS without_both,
       round(median((buy::DOUBLE/n)/nullif(buy_nohue,0)) FILTER (WHERE n >= 20),2) AS median_video_ratio_n20,
       count(*) FILTER (WHERE n >= 20) AS videos_n20,
       count(*) FILTER (WHERE n >= 20 AND buy::DOUBLE/n > buy_nohue) AS videos_n20_above
FROM h;
-- same for Home Assistant: per-channel direction
WITH h AS (SELECT cv.key, sum(cv.buy)/sum(cv.n*r.buy_noha) AS br, sum(cv.howto)/sum(cv.n*r.how_noha) AS hr, sum(n) AS c FROM cv JOIN r USING (key) WHERE ha GROUP BY 1 HAVING count(*) >= 3)
SELECT count(*) AS channels, count(*) FILTER (WHERE br < 1) AS buy_below, count(*) FILTER (WHERE hr > 1) AS howto_above, round(median(br),2) AS med_buy_ratio, round(median(hr),2) AS med_how_ratio FROM h;
-- Home Assistant without its biggest channel
WITH h AS (SELECT cv.*, buy_noha, how_noha FROM cv JOIN r USING (key) WHERE ha), tc AS (SELECT key FROM h GROUP BY 1 ORDER BY sum(n) DESC LIMIT 1)
SELECT (SELECT key FROM tc) AS left_out, round(sum(buy)/sum(n*buy_noha),2) AS buy_ratio, round(sum(howto)/sum(n*how_noha),2) AS how_ratio FROM h WHERE key NOT IN (SELECT key FROM tc);
-- hand check: all Hue titles
SELECT key, pub_local::DATE AS pub, n AS comments, buy, round(100.0*buy/n,1) AS buy_per_100, strip_accents(title) AS title FROM cv WHERE hue ORDER BY n DESC;
-- the record video: frequent words, if stored
SELECT v.key, strip_accents(v.title) AS title, (c.data->>'commentCount') AS n, (c.data->'intents'->>'purchaseIntent') AS buy, json_keys(c.data) AS keys
FROM analysis_comments_video c JOIN v ON v.id = c.video_id WHERE lower(v.title) LIKE '%wall washer%';
