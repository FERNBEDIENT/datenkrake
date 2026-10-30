-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k10_ngrams.sql --limit 250
-- K10, independent candidate search: word n-grams (1-3 words) in any title version of the 39,
-- counted by distinct channels. Shows every n-gram on >= 10 channels that contains a digit or
-- looks like a model name, so no single model with 11+ channels can hide.
CREATE TEMP TABLE tt AS
SELECT DISTINCT v.id, v.key, list_filter(string_split(regexp_replace(lower(nfc_normalize(t.title)), '[^a-z0-9äöüß+]+', ' ', 'g'), ' '), x -> x <> '') AS w
FROM v JOIN (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) t ON t.video_id = v.id;
CREATE TEMP TABLE ng AS
SELECT key, id, w[i] AS g FROM tt, range(1, len(w)+1) r(i)
UNION ALL SELECT key, id, w[i] || ' ' || w[i+1] FROM tt, range(1, len(w)) r(i)
UNION ALL SELECT key, id, w[i] || ' ' || w[i+1] || ' ' || w[i+2] FROM tt, range(1, len(w)-1) r(i);
SELECT g, count(DISTINCT key) AS chans, count(DISTINCT id) AS videos FROM ng
WHERE regexp_matches(g, '[0-9]') AND NOT regexp_matches(g, '^(19|20)[0-9][0-9]$|^[0-9]+$')
GROUP BY 1 HAVING count(DISTINCT key) >= 10 ORDER BY chans DESC, videos DESC;
