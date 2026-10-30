-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k13_sevdesk_early.sql --limit 200
-- K13: did the sevDesk ad reads start before 26.12.2020? Transcripts of the Spiel und Zeug videos
-- before 2021 whose description names sevdesk: segments around "Buchhaltung"/"Sponsor"/"unterstützt".
CREATE TEMP TABLE e AS
SELECT DISTINCT v.id, v.pub_local FROM v JOIN video_descriptions d ON d.video_id = v.id
WHERE v.key = 'spiel_und_zeug' AND v.pub_local < '2021-01-01' AND regexp_matches(lower(d.description), 'sevdesk');
SELECT count(*) videos, count(*) FILTER (WHERE id IN (SELECT video_id FROM transcript_segments)) with_transcript FROM e;
CREATE TEMP TABLE hit AS
SELECT s.video_id, s.start_s FROM transcript_segments s JOIN e ON e.id = s.video_id
WHERE regexp_matches(lower(s.text), 'buchhaltung|sponsor|unterstützt|präsentiert|partner|kostenlos testen|14 tage');
SELECT strftime(e.pub_local, '%Y-%m-%d') pub_day, s.video_id, s.start_s, s.text
FROM transcript_segments s JOIN e ON e.id = s.video_id
JOIN (SELECT video_id, min(start_s) t0 FROM hit GROUP BY 1) h ON h.video_id = s.video_id AND s.start_s BETWEEN h.t0 - 12 AND h.t0 + 10
ORDER BY e.pub_local, s.start_s;
