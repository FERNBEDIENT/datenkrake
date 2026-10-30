-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/94_sponsor_partner_unterstuetzt.sql --limit 60
-- Exploration for 06: sponsor vs. partner vs. 'unterstützt/präsentiert' phrases per upload year and channel.
CREATE TEMP TABLE _d AS
SELECT s.video_id, v.key, year(v.pub_local) yr, v.short, string_agg(lower(s.text), ' ' ORDER BY s.idx) AS doc
FROM transcript_segments s JOIN v ON v.id = s.video_id GROUP BY ALL;
CREATE TEMP TABLE _x AS SELECT video_id, key, yr,
  len(regexp_extract_all(doc, 'spons[oe]r (des|vom|von dem|dieses|dieser|der) (heutigen|video|folge)|heutigen? spons[oe]r')) AS sp,
  len(regexp_extract_all(doc, 'partner (des|vom|von dem|dieses|dieser|der) (heutigen|video|folge)|heutigen? partner')) AS pa,
  len(regexp_extract_all(doc, 'video wird (\S+ )?(unterstützt|präsentiert|gesponsert)|(unterstützt|präsentiert|gesponsert) (wird|von)')) AS un
FROM _d;
SELECT yr, sum(sp) sponsor, count(DISTINCT key) FILTER (WHERE sp>0) sp_ch, sum(pa) partner, count(DISTINCT key) FILTER (WHERE pa>0) pa_ch, sum(un) unterst, count(*) videos FROM _x GROUP BY 1 ORDER BY 1;
SELECT key, sum(sp) sponsor, sum(pa) partner, sum(un) unterst FROM _x GROUP BY 1 HAVING sum(sp)+sum(pa)+sum(un) > 0 ORDER BY sum(sp)+sum(pa)+sum(un) DESC;
