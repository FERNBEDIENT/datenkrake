-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k09_aqara_window.sql --limit 200
-- K09: every video of the 39 published 28.09.-12.10.2026 (Berlin) that names Aqara anywhere
-- (title versions, description versions, transcript), with what kind of mention it is.
CREATE TEMP TABLE w AS SELECT * FROM v WHERE pub_local >= '2026-09-28' AND pub_local < '2026-10-12';
CREATE TEMP TABLE dl AS
SELECT d.video_id, trim(l.line) AS line
FROM video_descriptions d JOIN w ON w.id = d.video_id,
     unnest(string_split(d.description, chr(10))) AS l(line)
WHERE regexp_matches(lower(l.line), 'aqara|akara');
CREATE TEMP TABLE tl AS
SELECT s.video_id, s.start_s, s.text FROM transcript_segments s JOIN w ON w.id = s.video_id
WHERE regexp_matches(lower(s.text), 'aqara|akara|achara|aquara');
SELECT strftime(w.pub_local, '%a %d.%m. %H:%M:%S') AS pub, w.key, w.id, w.short,
       regexp_matches(lower(w.title), 'aqara') OR EXISTS (SELECT 1 FROM video_titles t WHERE t.video_id=w.id AND regexp_matches(lower(t.title),'aqara')) AS in_title,
       (SELECT count(DISTINCT line) FROM dl WHERE dl.video_id=w.id) AS desc_lines,
       (SELECT count(*) FROM dl WHERE dl.video_id=w.id AND regexp_matches(lower(line), 'werbung|anzeige|sponsor|gesponsert|kooperation|zusammenarbeit|unterstützt|code|gutschein|rabatt|promo')) AS desc_paidish,
       (SELECT count(*) FROM tl WHERE tl.video_id=w.id) AS tr_segs,
       left(w.title, 70) AS title
FROM w
WHERE regexp_matches(lower(w.title), 'aqara') OR w.id IN (SELECT video_id FROM dl) OR w.id IN (SELECT video_id FROM tl)
   OR EXISTS (SELECT 1 FROM video_titles t WHERE t.video_id=w.id AND regexp_matches(lower(t.title),'aqara'))
ORDER BY w.pub_local;
-- the Aqara description lines that carry a disclosure/code word, per video
SELECT w.key, w.id, strftime(w.pub_local, '%d.%m. %H:%M') pub, left(dl.line, 160) AS line
FROM dl JOIN w ON w.id = dl.video_id
WHERE regexp_matches(lower(dl.line), 'werbung|anzeige|sponsor|gesponsert|kooperation|zusammenarbeit|unterstützt|code|gutschein|rabatt|promo')
GROUP BY ALL ORDER BY pub;
-- Techpool and Alex Kly: transcript segments with Aqara and a sponsor word nearby
SELECT w.key, s.start_s, left(s.text, 120) FROM transcript_segments s JOIN w ON w.id = s.video_id
WHERE w.id IN ('uuCSsRalg0s','XorCsf2XLNo') AND (regexp_matches(lower(s.text), 'aqara|akara|unterstützt|werbung|sponsor|gesponsert|kooperation|zur verfügung'))
ORDER BY w.key, s.start_s;
-- first lines of the Alex Kly and Techpool descriptions (latest version)
SELECT w.key, left(arg_max(d.description, d.last_seen_at), 400) FROM video_descriptions d JOIN w ON w.id=d.video_id
WHERE w.id IN ('uuCSsRalg0s','XorCsf2XLNo','Lm5snxBSCNA','HcZ8vd8Cw30') GROUP BY 1;
