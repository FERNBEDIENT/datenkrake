-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k09_aqara_more.sql --limit 200
-- K09: the borderline channels (Jan Pörtner, Smart-Live, T-Flow Short) and the spoken check
SELECT v.key, s.start_s, left(s.text, 110) FROM transcript_segments s JOIN v ON v.id = s.video_id
WHERE v.id IN ('Lm5snxBSCNA','HcZ8vd8Cw30','aL4zBwSvKW4','lbsV_LKzWaw','dxtrWcGdD9s','c974TdQQvMk','xK03dCCiF3U','DCBCx-4F2E4','hQy5U7Oicb0')
  AND regexp_matches(lower(s.text), 'werbung|sponsor|gesponsert|kooperation|unterstützt|zur verfügung|zusammenarbeit|bedank|danke an|rabatt|code|deal')
ORDER BY v.key, s.start_s;
SELECT v.key, v.id, t.is_generated, t.no_transcript FROM v LEFT JOIN transcripts t ON t.video_id=v.id WHERE v.id IN ('HcZ8vd8Cw30','BYpbvB3DP7s');
-- full latest description of Smart-Live and Jan Pörtner, lines with werbung/aqara
SELECT v.key, trim(l.line) AS line FROM v JOIN video_descriptions d ON d.video_id=v.id, unnest(string_split(d.description, chr(10))) l(line)
WHERE v.id IN ('HcZ8vd8Cw30','Lm5snxBSCNA') AND regexp_matches(lower(l.line), 'werbung|anzeige|\*|aqara|kooperation|gestellt|sponsor')
GROUP BY ALL;
