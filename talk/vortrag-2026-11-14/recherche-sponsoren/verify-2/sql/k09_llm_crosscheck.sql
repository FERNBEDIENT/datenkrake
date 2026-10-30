-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k09_llm_crosscheck.sql --limit 40
-- K09: LLM cross-check only (the count itself uses no LLM data): which model read the 9 videos and
-- whether its sponsor/adSegment/discount fields name Aqara
SELECT v.key, a.model,
       regexp_matches(lower(coalesce(a.data->>'$.description.sponsors', '') || ' ' || coalesce(a.data->>'$.adSegments', '') || ' ' || coalesce(a.data->>'$.discounts', '')), 'aqara') AS llm_names_aqara_as_sponsor_ad_or_discount
FROM v LEFT JOIN analysis_llm_video a ON a.video_id = v.id
WHERE v.id IN ('uuCSsRalg0s','hQy5U7Oicb0','c974TdQQvMk','xK03dCCiF3U','DCBCx-4F2E4','dxtrWcGdD9s','BYpbvB3DP7s','lbsV_LKzWaw','XorCsf2XLNo')
ORDER BY v.pub_local;
