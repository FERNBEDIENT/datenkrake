-- Documentation of the collector-gap detection in ../scripts/00_recon.py, as SQL.
-- The audit computes this in pandas against the snapshot; this is the readable statement
-- of the same logic, and it runs as-is against the live database.
--
-- api_calls has 0 rows and no code writes it, so collector health can only be
-- reconstructed from the observation timestamps. An hour is flagged low-coverage when it
-- holds fewer than 20% of the median non-zero hourly sample count. The threshold is a
-- screen for "possibly our outage", not a claim about cause.
WITH hourly AS (
  SELECT date_trunc('hour', observed_at)                      AS hour,
         count(*)                                             AS samples,
         count(DISTINCT video_id)                             AS videos,
         avg(CASE WHEN likes IS NULL THEN 1.0 ELSE 0.0 END)   AS likes_null_rate
  FROM video_stats
  GROUP BY 1
),
grid AS (
  SELECT generate_series(min(hour), max(hour), interval '1 hour') AS hour FROM hourly
),
filled AS (
  SELECT g.hour,
         coalesce(h.samples, 0) AS samples,
         coalesce(h.videos, 0)  AS videos,
         h.likes_null_rate
  FROM grid g LEFT JOIN hourly h USING (hour)
),
base AS (
  SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY samples) AS med
  FROM filled WHERE samples > 0
),
flagged AS (
  SELECT f.*, (f.samples < 0.2 * b.med) AS outage, b.med
  FROM filled f CROSS JOIN base b
),
-- Collapse consecutive flagged hours into runs.
runs AS (
  SELECT flagged.*,
         sum(CASE WHEN outage THEN 0 ELSE 1 END)
           OVER (ORDER BY hour ROWS UNBOUNDED PRECEDING) AS grp
  FROM flagged
)
SELECT min(hour)    AS start_utc,
       max(hour)    AS end_utc,
       count(*)     AS hours,
       sum(samples) AS samples_in_run,
       max(med)     AS median_hourly_baseline
FROM runs
WHERE outage
GROUP BY grp
HAVING count(*) >= 2
ORDER BY hours DESC;

-- The /next-endpoint failure proxy: poll-stats.ts writes likes = NULL when the /next
-- fetch throws, so the null rate over time is a fetch-health series. It is a proxy, and
-- is labelled as one everywhere it appears in the audit.
SELECT date_trunc('day', observed_at) AS day,
       count(*)                                            AS samples,
       avg(CASE WHEN likes IS NULL THEN 1.0 ELSE 0.0 END)  AS likes_null_rate
FROM video_stats
GROUP BY 1
ORDER BY 1;
