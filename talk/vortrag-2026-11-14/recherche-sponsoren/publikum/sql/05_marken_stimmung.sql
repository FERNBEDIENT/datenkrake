-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/publikum/sql/05_marken_stimmung.sql --limit 80
-- LLM reading (analysis_llm_video.brandSignals): per brand named in a video, the model scores the creator (creatorSentiment)
-- and the comments (audienceSentiment) from -2 to +2. 0 also stands for "no signal". Unchecked labels, used only to sort.
-- Restricted to the 39 channels and, for the main numbers, to claude-haiku-5-5 so the model mix cannot drive differences.
-- Coverage: analysis_llm_video rows for the 39 channels, backfilled up to 30.10.2026; later uploads have no analysis.

CREATE TEMP TABLE bs AS
SELECT l.video_id, l.model, v.key, v.short, v.pub_local,
       CASE lower(trim(u.b->>'brand'))
         WHEN 'philips hue' THEN 'philips hue' WHEN 'philips' THEN 'philips hue' WHEN 'hue' THEN 'philips hue'
         WHEN 'home assistant' THEN 'home assistant' WHEN 'nabu casa' THEN 'home assistant'
         WHEN 'avm' THEN 'avm / fritz' WHEN 'fritz' THEN 'avm / fritz' WHEN 'fritz!' THEN 'avm / fritz' WHEN 'avm fritz' THEN 'avm / fritz'
         WHEN 'ubiquiti' THEN 'ubiquiti / unifi' WHEN 'unifi' THEN 'ubiquiti / unifi'
         WHEN 'eq-3' THEN 'homematic' WHEN 'homematic ip' THEN 'homematic' WHEN 'eq3' THEN 'homematic'
         ELSE lower(trim(u.b->>'brand')) END AS brand,
       TRY_CAST(u.b->>'creatorSentiment' AS INTEGER) AS cs,
       TRY_CAST(u.b->>'audienceSentiment' AS INTEGER) AS aus
FROM analysis_llm_video l JOIN v ON v.id = l.video_id,
     unnest(from_json(l.data->'brandSignals', '["JSON"]')) AS u(b);

-- coverage and model mix
SELECT model, count(*) AS signals, count(DISTINCT video_id) AS videos, count(DISTINCT brand) AS brands,
       min(pub_local)::DATE AS first_pub, max(pub_local)::DATE AS last_pub
FROM bs GROUP BY 1 ORDER BY 2 DESC;
SELECT count(*) AS llm_videos_39, count(*) FILTER (WHERE model = 'claude-haiku-5-5') AS haiku_videos FROM analysis_llm_video l JOIN v ON v.id = l.video_id;

-- overall: creator vs comments, per model and Shorts vs long (the gap must hold within haiku)
SELECT model, short, count(*) AS signals,
       avg(cs) AS creator_mean, avg(aus) AS audience_mean,
       avg((cs > 0)::INT) AS creator_pos_share, avg((aus > 0)::INT) AS audience_pos_share,
       avg((aus < 0)::INT) AS audience_neg_share, avg((aus = 0)::INT) AS audience_zero_share,
       avg((aus > cs)::INT) AS audience_warmer, avg((aus < cs)::INT) AS audience_cooler
FROM bs WHERE cs IS NOT NULL AND aus IS NOT NULL GROUP BY 1, 2 ORDER BY 1, 2;

-- per brand, haiku only, long videos, brands with >= 40 signals on >= 6 channels and >= 20 non-zero audience readings
CREATE TEMP TABLE pb AS
SELECT brand, count(*) AS signals, count(DISTINCT key) AS channels,
       avg(cs) AS creator_mean, avg(aus) AS audience_mean, avg(aus) - avg(cs) AS gap,
       count(*) FILTER (WHERE aus <> 0) AS aud_nonzero,
       avg((aus > 0)::INT) FILTER (WHERE aus <> 0) AS aud_pos_of_nonzero
FROM bs WHERE model = 'claude-haiku-5-5' AND NOT short AND cs IS NOT NULL AND aus IS NOT NULL
GROUP BY 1 HAVING count(*) >= 40 AND count(DISTINCT key) >= 6 AND count(*) FILTER (WHERE aus <> 0) >= 20;
SELECT * FROM pb ORDER BY audience_mean DESC;

-- brands where the comments are at least as warm as the creator (gap >= 0)
SELECT brand, signals, channels, creator_mean, audience_mean, gap FROM pb WHERE gap >= -0.1 ORDER BY gap DESC;
