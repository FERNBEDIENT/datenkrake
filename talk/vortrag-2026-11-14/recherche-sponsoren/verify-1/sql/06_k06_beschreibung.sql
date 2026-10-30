-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/06_k06_beschreibung.sql --limit 60
-- K06: spoken pointers to the video description. Why do the two researchers' year shares differ?
-- One lowercased text per video (all caption lines joined), 39 channels. Three definitions:
--   A narrow  = the codes-und-links pattern (in der/in die/unten in der/in meiner (video)beschreibung,
--               unten/darunter/hier verlinkt, beschreibung verlinkt, link (ist) unten / in der beschreibung)
--   B broad   = the wie-gesagt pattern ((unten|hier|direkt)? in|aus|unter + article + (video|info)? beschreibung,
--               videobeschreibung, infobox)
--   C = B without "infobox"
CREATE TEMP TABLE d AS
SELECT s.video_id, v.key, v.short, year(v.pub_local) AS yr, v.duration_s,
       string_agg(lower(s.text), ' ' ORDER BY s.idx) AS doc
FROM transcript_segments s JOIN v ON v.id = s.video_id GROUP BY ALL;
CREATE TEMP TABLE f AS
SELECT video_id, key, short, yr,
  regexp_matches(doc, '(in der|in die|unten in der|in meiner) (video)?beschreibung|(unten|darunter|hier) verlinkt|beschreibung verlinkt|link (ist )?(unten|in der beschreibung)') AS a,
  regexp_matches(doc, '(in|aus|unter) (der|die|den|dem|meiner|meine|unserer) (video ?|info ?)?beschreibung|video ?beschreibung|info ?box') AS b,
  regexp_matches(doc, '(in|aus|unter) (der|die|den|dem|meiner|meine|unserer) (video ?|info ?)?beschreibung|video ?beschreibung') AS c,
  regexp_matches(doc, 'info ?box') AS ibox,
  regexp_matches(doc, 'beschreibung') AS any_beschreibung,
  len(regexp_extract_all(doc, '(unten |hier |direkt )?(in|aus|unter) (der|die|den|dem|meiner|meine|unserer) (video ?|info ?)?beschreibung|video ?beschreibung|info ?box')) AS n_b
FROM d;
-- totals (B reproduces 4,566?), long vs shorts
SELECT short, count(*) AS videos, sum(a::INT) AS a_videos, sum(b::INT) AS b_videos, sum(c::INT) AS c_videos, sum(n_b) AS b_mentions,
       round(100.0*avg(a::INT),1) AS a_pct, round(100.0*avg(b::INT),1) AS b_pct, round(100.0*avg(c::INT),1) AS c_pct
FROM f GROUP BY ROLLUP (short) ORDER BY 1;
-- per year, long videos
SELECT yr, count(*) AS long_with_transcript, round(100.0*avg(a::INT),1) AS a_pct, round(100.0*avg(b::INT),1) AS b_pct, round(100.0*avg(c::INT),1) AS c_pct,
       round(100.0*avg(ibox::INT),1) AS infobox_pct, round(100.0*avg(any_beschreibung::INT),1) AS any_beschreibung_pct
FROM f WHERE NOT short AND yr >= 2017 GROUP BY 1 ORDER BY 1;
-- what makes B > A in 2021? channels of 2021 long videos hit by B but not A
SELECT key, count(*) FILTER (WHERE b AND NOT a) AS b_not_a, count(*) FILTER (WHERE ibox) AS infobox, count(*) AS long_2021
FROM f WHERE NOT short AND yr = 2021 GROUP BY 1 ORDER BY 2 DESC LIMIT 8;
-- samples of B-not-A contexts in 2019-2021 (20, 60 characters around the first hit)
SELECT f.key, f.yr, regexp_extract(d.doc, '.{0,50}((in|aus|unter) (der|die|den|dem|meiner|meine|unserer) (video ?|info ?)?beschreibung|video ?beschreibung|info ?box).{0,40}', 0) AS ctx
FROM f JOIN d USING (video_id) WHERE NOT f.short AND f.yr BETWEEN 2019 AND 2021 AND f.b AND NOT f.a ORDER BY hash(f.video_id) LIMIT 20;
-- same channels early vs late (>= 10 transcribed long videos in 2019-2021 and in 2024-2026), definitions A, C, B
WITH p AS (SELECT key, CASE WHEN yr BETWEEN 2019 AND 2021 THEN 'early' WHEN yr BETWEEN 2024 AND 2026 THEN 'late' END AS per, a, b, c FROM f WHERE NOT short),
k AS (SELECT key FROM p GROUP BY 1 HAVING count(*) FILTER (WHERE per='early') >= 10 AND count(*) FILTER (WHERE per='late') >= 10)
SELECT per, count(DISTINCT key) AS channels, count(*) AS videos, round(100.0*avg(a::INT),1) AS a_pct, round(100.0*avg(c::INT),1) AS c_pct, round(100.0*avg(b::INT),1) AS b_pct
FROM p WHERE key IN (SELECT key FROM k) AND per IS NOT NULL GROUP BY 1 ORDER BY 1;
WITH p AS (SELECT key, CASE WHEN yr BETWEEN 2019 AND 2021 THEN 'early' WHEN yr BETWEEN 2024 AND 2026 THEN 'late' END AS per, a, b, c FROM f WHERE NOT short),
k AS (SELECT key FROM p GROUP BY 1 HAVING count(*) FILTER (WHERE per='early') >= 10 AND count(*) FILTER (WHERE per='late') >= 10),
s AS (SELECT key, avg(c::INT) FILTER (WHERE per='early') AS c_early, avg(c::INT) FILTER (WHERE per='late') AS c_late,
             avg(a::INT) FILTER (WHERE per='early') AS a_early, avg(a::INT) FILTER (WHERE per='late') AS a_late FROM p WHERE key IN (SELECT key FROM k) GROUP BY 1)
SELECT count(*) AS channels, count(*) FILTER (WHERE c_late > c_early) AS c_up, count(*) FILTER (WHERE a_late > a_early) AS a_up,
       round(100*median(c_early),1) AS c_med_early, round(100*median(c_late),1) AS c_med_late,
       round(100*median(a_early),1) AS a_med_early, round(100*median(a_late),1) AS a_med_late FROM s;
-- transcript coverage of long videos per year (selection risk)
SELECT year(pub_local) AS yr, count(*) AS long_videos, count(*) FILTER (WHERE id IN (SELECT video_id FROM d)) AS with_transcript,
       count(DISTINCT key) FILTER (WHERE id IN (SELECT video_id FROM d)) AS channels_with_transcript
FROM v WHERE NOT short AND year(pub_local) >= 2017 GROUP BY 1 ORDER BY 1;
