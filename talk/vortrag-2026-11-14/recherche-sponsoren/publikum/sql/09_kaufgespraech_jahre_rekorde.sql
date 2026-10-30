-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/publikum/sql/09_kaufgespraech_jahre_rekorde.sql --limit 60
-- Purchase/price talk in comments (analysis_comments_video.intents.purchaseIntent keyword hits, see 04) by publication year,
-- standardised by channel, and the single videos with the most of it. No LLM. Long videos, all before 24.08.2026.

CREATE TEMP TABLE cv AS
SELECT v.id, v.key, v.title, year(v.pub_local) AS y, v.pub_local,
       (c.data->>'commentCount')::BIGINT AS comments,
       (c.data->'intents'->>'purchaseIntent')::BIGINT AS buy,
       (c.data->'intents'->>'howToQuestion')::BIGINT AS howto
FROM analysis_comments_video c JOIN v ON v.id = c.video_id
WHERE NOT v.short AND (c.data->>'commentCount')::BIGINT > 0;
CREATE TEMP TABLE cr AS SELECT key, sum(buy)::DOUBLE / sum(comments) AS r_buy, sum(howto)::DOUBLE / sum(comments) AS r_howto FROM cv GROUP BY 1;

-- by year
SELECT y, count(*) AS videos, count(DISTINCT key) AS channels, sum(comments) AS comments,
       sum(buy) * 100.0 / sum(comments) AS buy_per_100, sum(buy) / sum(comments * r_buy) AS buy_obs_exp,
       sum(howto) / sum(comments * r_howto) AS howto_obs_exp
FROM cv JOIN cr USING (key) WHERE y >= 2018 GROUP BY 1 ORDER BY 1;

-- videos with the most purchase hits, and with the highest rate among videos with >= 100 comments
SELECT ch.title AS channel, cv.title, cv.pub_local::DATE AS published, cv.comments, cv.buy, cv.buy * 100.0 / cv.comments AS buy_per_100
FROM cv JOIN ch USING (key) ORDER BY cv.buy DESC LIMIT 10;
SELECT ch.title AS channel, cv.title, cv.pub_local::DATE AS published, cv.comments, cv.buy, cv.buy * 100.0 / cv.comments AS buy_per_100
FROM cv JOIN ch USING (key) WHERE cv.comments >= 100 ORDER BY buy_per_100 DESC LIMIT 10;
