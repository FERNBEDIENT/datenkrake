-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k10_titles.sql --limit 250
-- K10: every title (any version) behind the DXP4800 and FP2 counts, for reading by hand; present = anwesend.json
CREATE TEMP TABLE tt AS
SELECT DISTINCT v.id, v.key, v.short, v.pub_local, t.title,
       ' ' || regexp_replace(lower(nfc_normalize(t.title)), '[^a-z0-9äöüß+]+', ' ', 'g') || ' ' AS t
FROM v JOIN (SELECT video_id, title FROM video_titles UNION SELECT id, title FROM videos) t ON t.video_id = v.id;
CREATE TEMP TABLE pr AS
SELECT j.key, (j.value->>'present')::BOOLEAN AS present, (j.value->>'unsure')::BOOLEAN AS unsure
FROM read_text('talk/vortrag-2026-11-14/deck/data/anwesend.json') r, json_each(r.content::JSON->'channels') j;
SELECT CASE WHEN regexp_matches(t, ' dxp ?4800') THEN 'dxp4800' ELSE 'fp2' END AS model,
       regexp_matches(t, ' dxp ?4800 ?(plus|\+)') AS plus, tt.key, pr.present AND tt.key <> 'fernbedient' AS present, pr.unsure,
       tt.short, strftime(pub_local, '%Y-%m-%d') AS pub_day, tt.id, left(tt.title, 100) title
FROM tt LEFT JOIN pr USING (key)
WHERE regexp_matches(t, ' dxp ?4800| fp ?2 ')
ORDER BY 1, tt.key, pub_local;
-- present counts
SELECT CASE WHEN regexp_matches(t, ' dxp ?4800 ?(plus|\+)') THEN 'dxp4800 plus' ELSE 'fp2' END AS model,
  count(DISTINCT key) chans, count(DISTINCT key) FILTER (WHERE pr.present AND key <> 'fernbedient') present,
  count(DISTINCT key) FILTER (WHERE pr.present AND NOT pr.unsure AND key <> 'fernbedient') present_sure
FROM tt LEFT JOIN pr USING (key) WHERE regexp_matches(t, ' dxp ?4800 ?(plus|\+)| fp ?2 ') GROUP BY 1;
