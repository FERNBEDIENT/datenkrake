-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/04b_k04_other_shops.sql --limit 40
-- K04 break attempt: shop domains not in the researcher's list that beat AliExpress by description count.
CREATE TEMP TABLE cur AS
SELECT DISTINCT ON (d.video_id) d.video_id, v.key, v.short, v.pub_local, d.description
FROM video_descriptions d JOIN v ON v.id = d.video_id ORDER BY d.video_id, d.last_seen_at DESC;
-- per channel counts for a few candidate shop hosts
SELECT h, key, count(*) AS descriptions, min(pub_local)::DATE AS first_pub, max(pub_local)::DATE AS last_pub FROM (
  SELECT key, pub_local, unnest(['der-grashuepfer-shop.de','sonoff.tech','itead.cc','aliexpress','ebay.','tidd.ly','smarthome-finder.com']) AS h, description FROM cur)
WHERE contains(lower(description), h) GROUP BY 1, 2 ORDER BY 1, 3 DESC;
-- the lines with der-grashuepfer-shop.de (distinct, most frequent)
SELECT strip_accents(trim(l)) AS line, count(*) AS n FROM cur, unnest(string_split(description, chr(10))) AS t(l)
WHERE contains(lower(l), 'grashuepfer') GROUP BY 1 ORDER BY 2 DESC LIMIT 8;
SELECT strip_accents(trim(l)) AS line, count(*) AS n FROM cur, unnest(string_split(description, chr(10))) AS t(l)
WHERE contains(lower(l), 'sonoff.tech') OR contains(lower(l), 'itead.cc') GROUP BY 1 ORDER BY 2 DESC LIMIT 8;
SELECT strip_accents(trim(l)) AS line, count(*) AS n FROM cur, unnest(string_split(description, chr(10))) AS t(l)
WHERE contains(lower(l), 'aliexpress') GROUP BY 1 ORDER BY 2 DESC LIMIT 8;
-- shares: descriptions with sonoff.tech/itead.cc, with grashuepfer, with aliexpress (domain)
SELECT count(*) AS descriptions,
  sum(regexp_matches(lower(description), 'sonoff\.tech|itead\.cc')::INT) AS sonoff,
  sum(contains(lower(description), 'der-grashuepfer-shop.de')::INT) AS grashuepfer,
  sum(regexp_matches(lower(description), 'aliexpress\.(com|de|us)')::INT) AS aliexpress
FROM cur;
-- Amazon template check: how many Amazon descriptions carry an Amazon link only in a line that repeats in >= 20 descriptions of the same channel
CREATE TEMP TABLE al AS SELECT video_id, key, trim(l) AS line FROM cur, unnest(string_split(description, chr(10))) AS t(l)
WHERE regexp_matches(lower(l), '(amzn\.(to|eu)|amazon\.(de|com)|link\.amazon|amzlink\.to)/');
CREATE TEMP TABLE rep AS SELECT key, line, count(DISTINCT video_id) AS n FROM al GROUP BY 1, 2;
SELECT count(DISTINCT al.video_id) AS amazon_descriptions,
       count(DISTINCT al.video_id) FILTER (WHERE rep.n < 20) AS with_nontemplate_amazon_line
FROM al JOIN rep USING (key, line);
