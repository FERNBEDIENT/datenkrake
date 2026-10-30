-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/06_des_heutigen_videos.sql --limit 40
-- Fill in the blank: "der/die/das ___ des heutigen Videos" and "der heutige ___". Every transcript of the
-- 39 channels, one lower-cased text per video. The word in the slot is counted with "sponser" folded into
-- "sponsor". Year split for sponsor vs. partner.
CREATE TEMP TABLE _d AS
SELECT s.video_id, v.key, year(v.pub_local) AS yr, string_agg(lower(s.text), ' ' ORDER BY s.idx) AS doc
FROM transcript_segments s JOIN v ON v.id = s.video_id GROUP BY ALL;
CREATE TEMP TABLE _a AS
SELECT video_id, key, yr, replace(unnest(regexp_extract_all(doc, '(\S+) (des|vom) heutigen videos?', 1)), 'sponser', 'sponsor') AS w FROM _d;
CREATE TEMP TABLE _b AS
SELECT video_id, key, yr, replace(unnest(regexp_extract_all(doc, '(der|die|das|den|dem|vom|zum|mit dem) heutigen? (\S+)', 2)), 'sponser', 'sponsor') AS w FROM _d;
-- @rows des_heutigen_videos
SELECT regexp_replace(w, '[^a-zäöüß]', '', 'g') AS word, count(*) AS n, count(DISTINCT video_id) AS videos, count(DISTINCT key) AS channels
FROM _a GROUP BY 1 ORDER BY n DESC LIMIT 15;
-- @rows der_heutige
SELECT regexp_replace(w, '[^a-zäöüß]', '', 'g') AS word, count(*) AS n, count(DISTINCT video_id) AS videos, count(DISTINCT key) AS channels
FROM _b GROUP BY 1 ORDER BY n DESC LIMIT 20;
-- @rows sponsor_vs_partner by upload year (both patterns together)
WITH x AS (SELECT * FROM _a UNION ALL SELECT * FROM _b)
SELECT yr, count(*) FILTER (WHERE w LIKE 'sponsor%') AS sponsor, count(*) FILTER (WHERE w LIKE 'partner%') AS partner,
       count(DISTINCT key) FILTER (WHERE w LIKE 'sponsor%') AS sponsor_channels, count(DISTINCT key) FILTER (WHERE w LIKE 'partner%') AS partner_channels
FROM x WHERE yr >= 2019 GROUP BY 1 ORDER BY 1;
-- @rows partner_by_channel
WITH x AS (SELECT * FROM _a UNION ALL SELECT * FROM _b)
SELECT key, count(*) FILTER (WHERE w LIKE 'sponsor%') AS sponsor, count(*) FILTER (WHERE w LIKE 'partner%') AS partner
FROM x WHERE w LIKE 'sponsor%' OR w LIKE 'partner%' GROUP BY 1 ORDER BY partner DESC, sponsor DESC;
