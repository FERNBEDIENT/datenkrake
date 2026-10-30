-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/marken-zeitlich/sql/08_verify.sql --limit 60
-- Hand checks for named claims: the sevdesk read at Spiel und Zeug in the transcript (a few
-- words around "sev"), the SwitchBot codes of 2021, the first Aqara line at Flotomation.
CREATE TEMP TABLE sz AS
SELECT s.video_id, v.pub_local, s.start_s, s.text FROM transcript_segments s JOIN v ON v.id = s.video_id
WHERE v.key = 'spiel_und_zeug' AND regexp_matches(lower(s.text), 'sev|zev|seff|desk|buchhaltung');
SELECT year(pub_local) y, count(DISTINCT video_id) videos FROM sz WHERE regexp_matches(lower(text), 'desk') GROUP BY 1 ORDER BY 1;
SELECT v.key, v.pub_local::DATE d, v.id, regexp_extract(dd.description, '[^\n]*(10Florian|10smartlivenet|10Verdrahtet|82021BFDE)[^\n]*') line
FROM v JOIN video_descriptions dd ON dd.video_id = v.id
WHERE regexp_matches(dd.description, '10Florian|10smartlivenet|10Verdrahtet|82021BFDE') ORDER BY v.pub_local;
SELECT v.key, v.pub_local::DATE d, v.id, regexp_extract(dd.description, '[^\n]*Aqara Fensterkontakte[^\n]*') line
FROM v JOIN video_descriptions dd ON dd.video_id = v.id WHERE v.id = 'sHIXFPxcczk';
-- the sevdesk chapter "07:56 sevDesk Werbung (Code: SUZ2021)": what is said around 476 s
CREATE TEMP TABLE sv AS
SELECT v.id, v.pub_local, regexp_extract(dd.description, '(\d+):(\d+)\s*(Sponsor:?\s*)?sevDesk', 0) ch,
       regexp_extract(dd.description, '(\d+):(\d+)\s*(Sponsor:?\s*)?sevDesk', 1)::INT * 60
     + regexp_extract(dd.description, '(\d+):(\d+)\s*(Sponsor:?\s*)?sevDesk', 2)::INT AS t0
FROM v JOIN video_descriptions dd ON dd.video_id = v.id
WHERE v.key = 'spiel_und_zeug' AND regexp_matches(dd.description, '\d+:\d+\s*(Sponsor:?\s*)?sevDesk');
-- no transcript text is printed: per video, whether the 60 s after the chapter mark contain
-- "Sponsor" or "Buchhaltung" (the ASR spells the brand itself differently, so it is not searched)
SELECT sv.pub_local::DATE d, sv.id, sv.ch,
       bool_or(regexp_matches(lower(s.text), 'sponsor')) said_sponsor,
       bool_or(regexp_matches(lower(s.text), 'buchhaltung')) said_buchhaltung
FROM sv JOIN transcript_segments s ON s.video_id = sv.id AND s.start_s BETWEEN sv.t0 - 5 AND sv.t0 + 60
GROUP BY ALL ORDER BY 1;
