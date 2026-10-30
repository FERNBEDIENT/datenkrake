-- R07 check: other start days and weekly medians instead of daily maxima.
WITH w AS (
  SELECT channel_id, date_trunc('week', observed_at)::date AS wk, median(subscribers) AS s
  FROM channel_stats GROUP BY 1, 2)
SELECT r.name,
  max(s) FILTER (WHERE wk = DATE '2026-06-15') AS wk_0615, max(s) FILTER (WHERE wk = DATE '2026-07-06') AS wk_0706,
  max(s) FILTER (WHERE wk = DATE '2026-10-26') AS wk_1026,
  round(100.0 * (max(s) FILTER (WHERE wk = DATE '2026-10-26') / max(s) FILTER (WHERE wk = DATE '2026-06-15') - 1), 1) AS pct_from_jun15,
  round(100.0 * (max(s) FILTER (WHERE wk = DATE '2026-10-26') / max(s) FILTER (WHERE wk = DATE '2026-07-06') - 1), 1) AS pct_from_jul06
FROM w JOIN room r USING (channel_id)
WHERE r.name IN ('smarterkram', 'simon42', 'Alex Kly', 'Smartzeug', 'Richard Polzer')
GROUP BY 1 ORDER BY pct_from_jun15 DESC;

-- month by month, to see that smarterkram's growth is steady and not one jump
WITH d AS (SELECT channel_id, observed_at::date dd, max(subscribers) s FROM channel_stats GROUP BY 1, 2)
SELECT r.name, dd, s FROM d JOIN room r USING (channel_id)
WHERE r.name IN ('smarterkram', 'simon42') AND dd IN ('2026-06-20', '2026-07-20', '2026-08-20', '2026-09-20', '2026-10-20', '2026-10-29')
ORDER BY 1, 2;
