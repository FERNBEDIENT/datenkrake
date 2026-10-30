-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k13_sevdesk_checks.sql --limit 120
-- K13: (1) description versions with an SUZ code and the year check per version; (2) discounts per year;
-- (3) "sevdesk" spelled right anywhere, also across caption line breaks; (4) caption type of Spiel und Zeug.
CREATE TEMP TABLE dv AS
SELECT d.id AS ver, v.id, v.pub_local, d.description FROM video_descriptions d JOIN v ON v.id = d.video_id
WHERE v.key = 'spiel_und_zeug' AND regexp_matches(d.description, 'SUZ20[0-9][0-9]');
SELECT count(*) versions, count(DISTINCT id) videos,
       count(*) FILTER (WHERE list_distinct(list_transform(regexp_extract_all(description, 'SUZ(20[0-9][0-9])', 1), x -> x::INT)) <> [year(pub_local)]) AS versions_with_other_year
FROM dv;
SELECT year(pub_local) yr, list(DISTINCT regexp_extract(l.line, '([0-9]+) ?%', 1) ORDER BY regexp_extract(l.line, '([0-9]+) ?%', 1)) pct
FROM dv, unnest(string_split(description, chr(10))) l(line)
WHERE regexp_matches(l.line, 'SUZ20') AND regexp_matches(l.line, '%') GROUP BY 1 ORDER BY 1;
-- all SUZ-ish codes (incl. SUZ60PRO) per year
SELECT year(v.pub_local) yr, list(DISTINCT m ORDER BY m) codes FROM v JOIN video_descriptions d ON d.video_id = v.id,
  unnest(regexp_extract_all(d.description, '\bSUZ[A-Z0-9]+')) x(m) WHERE v.key='spiel_und_zeug' GROUP BY 1 ORDER BY 1;
-- whole-transcript check for the right spelling (catches "sev" | "desk" across two caption lines)
CREATE TEMP TABLE doc AS
SELECT s.video_id, string_agg(lower(s.text), ' ' ORDER BY s.idx) AS t FROM transcript_segments s JOIN v ON v.id = s.video_id GROUP BY 1;
SELECT count(*) AS videos_with_sevdesk_spelled_right FROM doc WHERE regexp_matches(t, 'sev ?-?desk');
SELECT t.is_generated, t.is_translated, t.lang, count(*) FROM transcripts t JOIN v ON v.id = t.video_id
WHERE v.key='spiel_und_zeug' AND NOT coalesce(t.no_transcript, false) GROUP BY ALL;
-- generated flag of the 25 videos with a misheard mention: any manual track among them?
SELECT t.is_generated, count(*) FROM transcripts t WHERE t.video_id IN ('0spsa3q__Sk','03JgdHTRSEc','2IAbXaYP5dY','42za1H8tPNQ','jYKdc6aDxeg','vGJ1LYxzSBk','gFSsPr29OpY','36nn42abR-w','1zOcvjCiGfA','sk7CE2LoVEg','VMw8DnwDj_w','7Y5O1HmpzQY','qoA5RfK7K1U','GZE4NSKKaZ0','Q_Vp80oAJek','x3udUG_D_uc','LzrqFAkcDp8','SmTnLw1mi1U','oOyzzgdvy_w','1gdZk1LNMNA','ZQioZoavxi4','2gF6gTgUiJY','qD32Y82nLZk','SQKCrL1tgrQ','KW1zuOAfiaQ') GROUP BY 1;
