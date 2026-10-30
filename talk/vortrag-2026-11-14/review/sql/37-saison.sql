-- saison: Christmas titles (Weihnacht/Christmas/Advent/Nikolaus in any seen title version), 39 channels, Berlin date, season Aug–Feb, median day per season
CREATE OR REPLACE TEMP VIEW xmas AS
WITH titles AS (
  SELECT id AS video_id, title FROM vv
  UNION
  SELECT t.video_id, t.title FROM video_titles t JOIN vv ON vv.id = t.video_id
), hit AS (
  SELECT DISTINCT video_id FROM titles WHERE regexp_matches(title, '(?i)(weihnacht|christmas|advent|nikolaus)')
)
SELECT vv.id, vv.key, vv.is_short, vv.pub_berlin::date AS day,
       CASE WHEN month(vv.pub_berlin) >= 8 THEN year(vv.pub_berlin)
            WHEN month(vv.pub_berlin) <= 2 THEN year(vv.pub_berlin) - 1 END AS season
FROM hit JOIN vv ON vv.id = hit.video_id;

SELECT season, count(*) AS videos, count(DISTINCT key) AS channels, min(day) AS first_day,
       quantile_disc(day, 0.5) AS median_lower, median(day) AS median_mid
FROM xmas WHERE season IS NOT NULL GROUP BY 1 ORDER BY 1;

-- n on the slide: seasons 2019/20 onward (the chart starts there), out-of-season titles excluded
SELECT count(*) FILTER (WHERE season >= 2019) AS n_from_2019, count(*) FILTER (WHERE season IS NOT NULL) AS n_all_seasons,
       count(*) FILTER (WHERE season IS NULL) AS out_of_season, count(*) AS all_hits FROM xmas;

-- all titles out of season (March–July): what kind of titles are they
SELECT x.key, x.day, v.title FROM xmas x JOIN vv v ON v.id = x.id WHERE x.season IS NULL ORDER BY x.day LIMIT 15;

-- earliest and latest of the shown seasons, and the current season so far (2026/27 up to the snapshot)
SELECT x.season, x.day, x.key, x.is_short, v.title FROM xmas x JOIN vv v ON v.id = x.id
WHERE x.season >= 2019 AND (month(x.day) IN (8, 9, 10) OR month(x.day) IN (1, 2)) ORDER BY x.day;
SELECT count(*) AS season_2026_so_far FROM xmas WHERE season = 2026;

-- false positives: titles that match but are not Christmas videos (e.g. "Adventskalender" is fine, but "Advanced"? "Advent" also matches "Adventure"?)
SELECT x.season, x.key, v.title FROM xmas x JOIN vv v ON v.id = x.id
WHERE x.season >= 2019 AND NOT regexp_matches(v.title, '(?i)(weihnacht|christmas|advent|nikolaus)')
ORDER BY x.season LIMIT 20;
SELECT x.season, x.key, v.title FROM xmas x JOIN vv v ON v.id = x.id
WHERE x.season >= 2019 AND regexp_matches(v.title, '(?i)(adventure|advent[^s ]|nikolaus[a-z])') LIMIT 20;

-- headline: median of the finished seasons' medians 2019/20–2025/26
WITH m AS (SELECT season, quantile_disc(day, 0.5) AS med FROM xmas WHERE season BETWEEN 2019 AND 2025 GROUP BY 1)
SELECT list(strftime(med, '%m-%d') ORDER BY strftime(med, '%m-%d')) AS medians,
       (SELECT quantile_disc(strftime(day, '%m-%d'), 0.5) FROM xmas WHERE season BETWEEN 2019 AND 2025) AS pooled_median_day
FROM m;

-- the pipeline's season median uses only titles from August on (Jan/Feb dropped) and the lower median (quantile_disc):
-- per season: pipeline-style median vs. true median of all season titles
SELECT season, count(*) AS n, count(*) FILTER (WHERE month(day) >= 8) AS n_aug_dec,
       quantile_disc(day, 0.5) FILTER (WHERE month(day) >= 8) AS median_pipeline_style,
       median(day) AS median_all_titles
FROM xmas WHERE season BETWEEN 2019 AND 2025 GROUP BY 1 ORDER BY 1;

-- pooled over all 140 titles 2019/20–2025/26: the typical Christmas video (each video counts once)
SELECT count(*) AS n,
       quantile_disc(strftime(day, '%m-%d'), 0.5) AS pooled_median_lower,
       quantile_disc(strftime(day, '%m-%d'), 0.5) FILTER (WHERE month(day) >= 8) AS pooled_median_aug_dec
FROM xmas WHERE season BETWEEN 2019 AND 2025;
-- the two middle values of the pooled distribution (n = 140: positions 70 and 71, season order Aug→Feb)
SELECT rn, md FROM (
  SELECT row_number() OVER (ORDER BY CASE WHEN month(day) >= 8 THEN 0 ELSE 1 END, strftime(day, '%m-%d')) AS rn,
         strftime(day, '%m-%d') AS md
  FROM xmas WHERE season BETWEEN 2019 AND 2025
) WHERE rn IN (70, 71);
