-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k13_sevdesk_desc.sql --limit 120
-- K13: what the sevDesk counts in descriptions are. Every description line (any version) of the 39
-- that names sevdesk, grouped into line types, with the videos and dates behind each type.
CREATE TEMP TABLE sl AS
SELECT DISTINCT v.id, v.key, v.pub_local, v.short, trim(l.line) AS line
FROM video_descriptions d JOIN v ON v.id = d.video_id, unnest(string_split(d.description, chr(10))) l(line)
WHERE regexp_matches(lower(l.line), 'sev ?-?desk');
SELECT key, count(DISTINCT id) videos, min(pub_local)::DATE first_pub, max(pub_local)::DATE last_pub FROM sl GROUP BY 1;
-- line types: with an SUZ code, with Werbung/Anzeige/Sponsor wording, others
SELECT CASE WHEN regexp_matches(line, 'SUZ20[0-9][0-9]') THEN 'code SUZyyyy'
            WHEN regexp_matches(lower(line), 'werbung|anzeige|sponsor|partner|kooperation|unterstützt') THEN 'disclosure word, no SUZ code'
            ELSE 'other' END AS kind,
       count(DISTINCT id) videos, min(pub_local)::DATE first_pub, max(pub_local)::DATE last_pub, count(DISTINCT line) distinct_lines
FROM sl GROUP BY 1 ORDER BY 1;
-- the most common line texts (boilerplate?)
SELECT left(line, 150) line, count(DISTINCT id) videos, min(pub_local)::DATE first_pub, max(pub_local)::DATE last_pub FROM sl GROUP BY 1 ORDER BY 2 DESC LIMIT 25;
-- videos with an SUZ code: per publication year, and code year vs publication year
SELECT year(pub_local) yr, count(DISTINCT id) videos, list(DISTINCT regexp_extract(line, 'SUZ20[0-9][0-9]')) codes,
       count(DISTINCT id) FILTER (WHERE regexp_extract(line, 'SUZ(20[0-9][0-9])', 1)::INT <> year(pub_local)) AS code_year_mismatch
FROM sl WHERE regexp_matches(line, 'SUZ20[0-9][0-9]') GROUP BY 1 ORDER BY 1;
-- earliest sevdesk lines (before 2021-01-01)
SELECT strftime(pub_local, '%Y-%m-%d') pub_day, id, short, left(line, 160) line FROM sl WHERE pub_local < '2021-03-01' ORDER BY pub_local;
-- versions: descriptions first seen when? (descriptions are only stored since 2026)
SELECT min(d.first_seen_at)::DATE first_seen_min, max(d.first_seen_at)::DATE first_seen_max, count(*) versions
FROM video_descriptions d WHERE d.video_id IN (SELECT id FROM sl);
