-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k09_aqara_more2.sql --limit 200
-- K09: disclosure context of simon42, Alles Automatisch, smartrev; Jan Pörtner's thanks; Alex Kly's intro
SELECT v.key, trim(l.line) AS line FROM v JOIN video_descriptions d ON d.video_id=v.id, unnest(string_split(d.description, chr(10))) l(line)
WHERE v.id IN ('xK03dCCiF3U','DCBCx-4F2E4','dxtrWcGdD9s') AND regexp_matches(lower(l.line), 'werbung|anzeige|kooperation|gestellt|sponsor|partner|unterstütz|aqara')
GROUP BY ALL ORDER BY 1;
SELECT v.key, s.start_s, s.text FROM transcript_segments s JOIN v ON v.id=s.video_id
WHERE (v.id='Lm5snxBSCNA' AND s.start_s BETWEEN 1215 AND 1245) OR (v.id='XorCsf2XLNo' AND s.start_s BETWEEN 10 AND 40)
   OR (v.id='dxtrWcGdD9s' AND regexp_matches(lower(s.text),'akara|aqara|werbung|partner|sponsor|danke'))
   OR (v.id='uuCSsRalg0s' AND s.start_s BETWEEN 40 AND 60)
ORDER BY v.key, s.start_s;
