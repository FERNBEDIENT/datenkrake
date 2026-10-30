-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k09_switchbot_check.sql --limit 80
-- K09: the runner-up wave (SwitchBot, 23.-27.10.2024, description or spoken) read by hand, plus the
-- long videos in the Prime Deal Days window 29.09.-07.10.2026
SELECT v.key, s.start_s, left(s.text, 100) txt FROM transcript_segments s JOIN v ON v.id = s.video_id
WHERE v.id IN ('EfaKiNDheCw','HLptp5JIcjI','ZqUTizaS00o','4XTPWBBBqlc')
  AND regexp_matches(lower(s.text), 'sponsor|gesponsert|werbung|kooperation|unterstützt (von|durch)|zur verfügung gestellt|rabatt|code')
ORDER BY 1, 2;
SELECT v.key, left(trim(l.line), 140) line FROM v JOIN video_descriptions d ON d.video_id = v.id, unnest(string_split(d.description, chr(10))) l(line)
WHERE v.id IN ('EfaKiNDheCw','HLptp5JIcjI','ZqUTizaS00o','4XTPWBBBqlc') AND regexp_matches(lower(l.line), 'werbung|anzeige|sponsor|kooperation|gestellt|code|switchbot')
GROUP BY ALL ORDER BY 1;
SELECT count(*) long_videos FROM v WHERE NOT short AND pub_local >= '2026-09-29' AND pub_local < '2026-10-08';
