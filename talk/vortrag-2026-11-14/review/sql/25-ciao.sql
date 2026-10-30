-- 25 ciao: how many long videos end with Ciao, and how high YouTube's "most replayed" curve is at the end (headline "Jedes zweite Video endet mit Ciao – gehört wird es kaum"; 49 %, 2.631 von 5.360; Jan Pörtner 87 %, 123; curve end 10 %, 1.288 videos)
-- quiet
CREATE OR REPLACE TEMP TABLE lv AS
SELECT vv.id, vv.key, vv.was_livestream, vv.duration_s
FROM vv
WHERE NOT vv.is_short
  AND NOT (vv.was_livestream AND coalesce(vv.duration_s, 0) > 3600);

-- (1) closer text of the transcript analysis (last ~30 words): "ciao" alone vs "ciao or tschüss"
WITH c AS (
  SELECT lv.key, lower(a.data->>'closer') AS closer
  FROM lv JOIN analysis_video a ON a.video_id = lv.id
  WHERE a.data->>'closer' IS NOT NULL AND length(a.data->>'closer') > 0
)
SELECT count(*) AS n_long_with_closer,
       count(*) FILTER (WHERE closer LIKE '%ciao%' OR closer LIKE '%tschüss%' OR closer LIKE '%tschüs%') AS ciao_or_tschuess,
       round(100.0 * count(*) FILTER (WHERE closer LIKE '%ciao%' OR closer LIKE '%tschüss%' OR closer LIKE '%tschüs%') / count(*), 1) AS pct_ciao_or_tschuess,
       count(*) FILTER (WHERE closer LIKE '%ciao%') AS ciao_only,
       round(100.0 * count(*) FILTER (WHERE closer LIKE '%ciao%') / count(*), 1) AS pct_ciao_only,
       count(*) FILTER (WHERE closer LIKE '%tschüss%' OR closer LIKE '%tschüs%') AS tschuess_only_or_both
FROM c;

-- (2) independent of the analysis: the last 45 seconds of the caption track
WITH last AS (
  SELECT s.video_id, max(s.start_s + s.duration_s) AS e FROM transcript_segments s JOIN lv ON lv.id = s.video_id GROUP BY 1
), tail AS (
  SELECT s.video_id, lower(string_agg(s.text, ' ')) AS t
  FROM transcript_segments s JOIN last USING (video_id)
  WHERE s.start_s >= last.e - 45 GROUP BY 1
)
SELECT count(*) AS n, count(*) FILTER (WHERE t LIKE '%ciao%' OR t LIKE '%tschüs%') AS ciao_or_tschuess,
       round(100.0 * count(*) FILTER (WHERE t LIKE '%ciao%' OR t LIKE '%tschüs%') / count(*), 1) AS pct,
       count(*) FILTER (WHERE t LIKE '%ciao%') AS ciao_only
FROM tail;

-- (3) per channel, room creators by default and the scene record (channels with >= 20 long videos with closer)
WITH c AS (
  SELECT lv.key, lower(a.data->>'closer') AS closer
  FROM lv JOIN analysis_video a ON a.video_id = lv.id
  WHERE a.data->>'closer' IS NOT NULL AND length(a.data->>'closer') > 0
)
SELECT key, count(*) AS videos,
       round(100.0 * avg((closer LIKE '%ciao%' OR closer LIKE '%tschüs%')::int), 1) AS pct_ciao_or_tschuess,
       round(100.0 * avg((closer LIKE '%ciao%')::int), 1) AS pct_ciao_only
FROM c GROUP BY key HAVING count(*) >= 20 ORDER BY pct_ciao_or_tschuess DESC LIMIT 8;

-- (4) most-replayed curve: mean score per marker index over long videos with a heatmap
WITH h AS (
  SELECT m.video_id, m.idx, m.score FROM heatmap_markers m JOIN lv ON lv.id = m.video_id
), per AS (
  SELECT idx, avg(score) AS mean_score, count(DISTINCT video_id) AS videos FROM h GROUP BY idx
)
SELECT (SELECT count(DISTINCT video_id) FROM h) AS heatmap_videos,
       (SELECT count(DISTINCT idx) FROM h) AS markers,
       round(max(mean_score) FILTER (WHERE idx = 0), 3) AS first_marker,
       round(max(mean_score), 3) AS max_mean,
       arg_max(idx, mean_score) AS max_at_idx,
       round(max(mean_score) FILTER (WHERE idx = 99), 4) AS last_marker,
       round(max(mean_score) FILTER (WHERE idx = 99) / max(mean_score), 3) AS end_vs_max,
       round(median(mean_score) FILTER (WHERE idx BETWEEN 10 AND 90), 3) AS plateau_median,
       round(max(mean_score) FILTER (WHERE idx = 99) / median(mean_score) FILTER (WHERE idx BETWEEN 10 AND 90), 3) AS end_vs_plateau,
       round(max(mean_score) FILTER (WHERE idx BETWEEN 2 AND 99), 3) AS max_without_start,
       round(max(mean_score) FILTER (WHERE idx = 99) / max(mean_score) FILTER (WHERE idx BETWEEN 2 AND 99), 3) AS end_vs_max_without_start
FROM per;

-- (5) do the heatmap videos and the Ciao videos overlap? curve end for Ciao videos only
WITH c AS (
  SELECT lv.id FROM lv JOIN analysis_video a ON a.video_id = lv.id
  WHERE lower(a.data->>'closer') LIKE '%ciao%' OR lower(a.data->>'closer') LIKE '%tschüs%'
), per AS (
  SELECT m.idx, avg(m.score) AS s, count(DISTINCT m.video_id) AS n FROM heatmap_markers m JOIN c ON c.id = m.video_id GROUP BY m.idx
)
SELECT max(n) AS ciao_videos_with_heatmap, round(max(s) FILTER (WHERE idx = 99) / max(s), 3) AS end_vs_max,
       round(max(s) FILTER (WHERE idx = 99) / max(s) FILTER (WHERE idx BETWEEN 2 AND 99), 3) AS end_vs_max_without_start
FROM per;

-- (6) the pipeline's pattern split up: Ciao (incl. "tschau") vs Tschüss only
WITH c AS (
  SELECT lower(a.data->>'closer') AS cl
  FROM lv JOIN analysis_video a ON a.video_id = lv.id
  WHERE coalesce(a.data->>'closer', '') <> ''
)
SELECT count(*) AS n,
       count(*) FILTER (WHERE regexp_matches(cl, 'ciao|tschüss|tschüs|tschau')) AS pipeline_pattern,
       count(*) FILTER (WHERE regexp_matches(cl, 'ciao|tschau')) AS ciao_incl_tschau,
       round(100.0 * count(*) FILTER (WHERE regexp_matches(cl, 'ciao|tschau')) / count(*), 1) AS pct_ciao_incl_tschau,
       count(*) FILTER (WHERE regexp_matches(cl, 'tschüss|tschüs') AND NOT regexp_matches(cl, 'ciao|tschau')) AS tschuess_without_ciao
FROM c;
