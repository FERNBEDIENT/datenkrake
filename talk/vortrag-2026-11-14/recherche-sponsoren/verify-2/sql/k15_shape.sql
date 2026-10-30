-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/verify-2/sql/k15_shape.sql --limit 50
-- K15: shape of brandSignals and of the comment-related keys in analysis_llm_video
SELECT json_keys(a.data) keys, a.data->'brandSignals'->0 AS first_signal FROM analysis_llm_video a JOIN v ON v.id=a.video_id
WHERE a.model='claude-haiku-5-5' AND NOT v.short AND json_array_length(a.data->'brandSignals') > 1 LIMIT 2;
