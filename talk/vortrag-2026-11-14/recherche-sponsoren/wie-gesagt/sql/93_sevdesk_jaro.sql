-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/93_sevdesk_jaro.sql --limit 80
-- Dead end: fuzzy search (jaro_winkler on word pairs) for sevDesk spellings. Mostly noise ('sie es', 'sinne des'), because the captions split the name into German words; replaced by hand reading in 01_sevdesk.sql.
CREATE TEMP TABLE _vd AS SELECT DISTINCT d.video_id FROM video_descriptions d JOIN v ON v.id = d.video_id WHERE lower(d.description) LIKE '%sevdesk%';
CREATE TEMP TABLE _tok AS SELECT s.video_id, s.idx, unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9.]+')) AS w
FROM transcript_segments s WHERE s.video_id IN (SELECT video_id FROM _vd);
CREATE TEMP TABLE _t2 AS SELECT video_id, w, lead(w) OVER (PARTITION BY video_id ORDER BY idx, rowid) AS w2 FROM (SELECT rowid, * FROM _tok WHERE w <> '');
SELECT w || ' ' || coalesce(w2,'') bgs, count(*) n, count(DISTINCT video_id) vids, round(max(jaro_winkler_similarity(w || coalesce(w2,''), 'sevdesk')), 3) jw FROM _t2 WHERE jaro_winkler_similarity(w || coalesce(w2,''), 'sevdesk') >= 0.8 OR jaro_winkler_similarity(w, 'sevdesk') >= 0.8 GROUP BY 1 ORDER BY n DESC;
