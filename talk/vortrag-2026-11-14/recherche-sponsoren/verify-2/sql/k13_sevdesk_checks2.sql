-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k13_sevdesk_checks2.sql --limit 120
-- K13: lines with an SUZyyyy code that do not name sevdesk; the one manual caption track among the 25 videos
SELECT year(v.pub_local) yr, count(DISTINCT v.id) videos, list(DISTINCT left(trim(l.line), 110)) lines
FROM v JOIN video_descriptions d ON d.video_id = v.id, unnest(string_split(d.description, chr(10))) l(line)
WHERE v.key='spiel_und_zeug' AND regexp_matches(l.line, 'SUZ20[0-9][0-9]') AND NOT regexp_matches(lower(l.line), 'sev ?desk')
GROUP BY 1 ORDER BY 1;
-- videos with SUZyyyy anywhere vs. with a sevdesk line anywhere in the same version
SELECT count(DISTINCT v.id) suz_videos,
       count(DISTINCT v.id) FILTER (WHERE regexp_matches(lower(d.description), 'sev ?desk')) AS also_sevdesk_in_version
FROM v JOIN video_descriptions d ON d.video_id = v.id WHERE v.key='spiel_und_zeug' AND regexp_matches(d.description, 'SUZ20[0-9][0-9]');
SELECT t.video_id, t.is_generated, t.lang, strftime(v.pub_local,'%Y-%m-%d') pub_day FROM transcripts t JOIN v ON v.id=t.video_id
WHERE t.video_id IN ('0spsa3q__Sk','03JgdHTRSEc','2IAbXaYP5dY','42za1H8tPNQ','jYKdc6aDxeg','vGJ1LYxzSBk','gFSsPr29OpY','36nn42abR-w','1zOcvjCiGfA','sk7CE2LoVEg','VMw8DnwDj_w','7Y5O1HmpzQY','qoA5RfK7K1U','GZE4NSKKaZ0','Q_Vp80oAJek','x3udUG_D_uc','LzrqFAkcDp8','SmTnLw1mi1U','oOyzzgdvy_w','1gdZk1LNMNA','ZQioZoavxi4','2gF6gTgUiJY','qD32Y82nLZk','SQKCrL1tgrQ','KW1zuOAfiaQ') AND NOT t.is_generated;
