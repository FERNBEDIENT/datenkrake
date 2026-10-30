-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/publikum/sql/08_sponsor_vs_ohne_stimmung.sql --limit 80
-- LLM reading only (analysis_llm_video, claude-haiku-5-5, long videos, 39 channels). For brands that appear both as the
-- sponsor of a video (adSegments[].sponsor, not own product) and as a plain mention elsewhere: is the comment sentiment
-- (brandSignals.audienceSentiment) different when the same brand pays for the video? Also the overall creator-vs-comments gap.

CREATE TEMP TABLE bs AS
SELECT l.video_id, v.key, lower(trim(u.b->>'brand')) AS brand,
       TRY_CAST(u.b->>'creatorSentiment' AS INTEGER) AS cs, TRY_CAST(u.b->>'audienceSentiment' AS INTEGER) AS aus
FROM analysis_llm_video l JOIN v ON v.id = l.video_id, unnest(from_json(l.data->'brandSignals', '["JSON"]')) AS u(b)
WHERE l.model = 'claude-haiku-5-5' AND NOT v.short;
DELETE FROM bs WHERE cs IS NULL OR aus IS NULL;

CREATE TEMP TABLE spons AS
SELECT DISTINCT l.video_id, lower(trim(u.s->>'sponsor')) AS brand
FROM analysis_llm_video l JOIN v ON v.id = l.video_id, unnest(from_json(l.data->'adSegments', '["JSON"]')) AS u(s)
WHERE l.model = 'claude-haiku-5-5' AND NOT v.short AND coalesce((u.s->>'isOwnProduct'), 'false') <> 'true';

CREATE TEMP TABLE bss AS
SELECT bs.*, (s.video_id IS NOT NULL) AS sponsored FROM bs LEFT JOIN spons s USING (video_id, brand);

-- overall
SELECT sponsored, count(*) AS signals, count(DISTINCT video_id) AS videos, count(DISTINCT key) AS channels,
       avg(cs) AS creator_mean, avg(aus) AS audience_mean, avg((aus = 0)::INT) AS audience_zero_share,
       avg((aus > 0)::INT) FILTER (WHERE aus <> 0) AS pos_share_of_nonzero
FROM bss GROUP BY 1;

-- same brand, both sides, brands with >= 8 sponsored and >= 20 plain signals
SELECT brand, count(*) FILTER (WHERE sponsored) AS sp_n, count(*) FILTER (WHERE NOT sponsored) AS plain_n,
       avg(aus) FILTER (WHERE sponsored) AS sp_audience, avg(aus) FILTER (WHERE NOT sponsored) AS plain_audience,
       avg(cs) FILTER (WHERE sponsored) AS sp_creator, avg(cs) FILTER (WHERE NOT sponsored) AS plain_creator
FROM bss GROUP BY 1 HAVING count(*) FILTER (WHERE sponsored) >= 8 AND count(*) FILTER (WHERE NOT sponsored) >= 20
ORDER BY sp_n DESC;

-- brands where creators are warmer than comments (gap per brand, brands with >= 40 signals on >= 6 channels)
SELECT count(*) AS brands, count(*) FILTER (WHERE avg_cs > avg_aus) AS creator_warmer, count(*) FILTER (WHERE avg_aus >= avg_cs) AS comments_warmer_or_equal,
       list(brand) FILTER (WHERE avg_aus >= avg_cs) AS which
FROM (SELECT brand, avg(cs) AS avg_cs, avg(aus) AS avg_aus FROM bs GROUP BY 1
      HAVING count(*) >= 40 AND count(DISTINCT key) >= 6 AND count(*) FILTER (WHERE aus <> 0) >= 20);
