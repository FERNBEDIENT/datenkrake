-- R07 smarterkram grows as fast as simon42: subscribers from 20 June to 29 October 2026.
-- Daily maximum of channel_stats.subscribers (first polls can be glitches, see the
-- fun-facts README). Common start day 2026-06-20 because smarterkram and T-Flow were only
-- added on 2 June. Subscriber counts are rounded by YouTube to three significant digits.
CREATE OR REPLACE TEMP TABLE d AS
SELECT channel_id, observed_at::date AS dd, max(subscribers) AS s FROM channel_stats GROUP BY 1, 2;

SELECT r.name,
  max(s) FILTER (WHERE dd = DATE '2026-06-20') AS subs_0620,
  max(s) FILTER (WHERE dd = DATE '2026-10-29') AS subs_1029,
  max(s) FILTER (WHERE dd = DATE '2026-10-29') - max(s) FILTER (WHERE dd = DATE '2026-06-20') AS gained,
  round(100.0 * (max(s) FILTER (WHERE dd = DATE '2026-10-29') - max(s) FILTER (WHERE dd = DATE '2026-06-20'))
        / max(s) FILTER (WHERE dd = DATE '2026-06-20'), 1) AS pct
FROM d JOIN room r USING (channel_id) GROUP BY 1 ORDER BY pct DESC;

-- rounding bounds for the two leaders: worst case for smarterkram vs best case for simon42
SELECT round(100.0 * (28350 - 21450) / 21450, 1) AS smarterkram_min_pct,
       round(100.0 * (28450 - 21350) / 21350, 1) AS smarterkram_max_pct,
       round(100.0 * (273500 - 208500) / 208500, 1) AS simon42_min_pct,
       round(100.0 * (274500 - 207500) / 207500, 1) AS simon42_max_pct;

-- all 39 visible channels, for context (who else grew a third)
SELECT vis.name, vis.in_room,
  round(100.0 * (max(s) FILTER (WHERE dd = DATE '2026-10-29') - max(s) FILTER (WHERE dd = DATE '2026-06-20'))
        / max(s) FILTER (WHERE dd = DATE '2026-06-20'), 1) AS pct,
  max(s) FILTER (WHERE dd = DATE '2026-06-20') AS subs_0620
FROM d JOIN vis USING (channel_id) GROUP BY 1, 2 HAVING subs_0620 >= 500 ORDER BY pct DESC LIMIT 6;
