-- Subscriber milestones that could fall around the Gastspiel (14.11.2026).
-- Daily maximum of the displayed count (YouTube shows 3 significant digits), pace over
-- the last 28 days (01.10. -> 29.10.), linear projection to 14.11. Re-run on 12.11.
SET TimeZone='UTC';

CREATE OR REPLACE TEMP VIEW vis AS
SELECT id, title FROM channels WHERE id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);

WITH d AS (SELECT channel_id, observed_at::date AS dy, max(subscribers) AS subs FROM channel_stats GROUP BY 1, 2),
p AS (
  SELECT vis.title, a.subs AS s1001, b.subs AS s1015, c.subs AS s1029,
         (c.subs - a.subs) / 28.0 AS per_day_28, (c.subs - b.subs) / 14.0 AS per_day_14
  FROM vis JOIN d a ON a.channel_id = vis.id AND a.dy = '2026-10-01'
           JOIN d b ON b.channel_id = vis.id AND b.dy = '2026-10-15'
           JOIN d c ON c.channel_id = vis.id AND c.dy = '2026-10-29'),
m AS (SELECT *, s1029 + 16 * per_day_14 AS proj_1114_14, s1029 + 16 * per_day_28 AS proj_1114_28,
             CASE WHEN s1029 < 1000 THEN (floor(s1029 / 100) + 1) * 100
                  WHEN s1029 < 10000 THEN (floor(s1029 / 1000) + 1) * 1000
                  WHEN s1029 < 100000 THEN (floor(s1029 / 10000) + 1) * 10000
                  ELSE (floor(s1029 / 100000) + 1) * 100000 END AS next_round
      FROM p)
SELECT title, s1001, s1015, s1029, round(per_day_28) AS per_day_28, round(per_day_14) AS per_day_14,
       round(proj_1114_14) AS proj_1114_14, round(proj_1114_28) AS proj_1114_28, next_round,
       CASE WHEN per_day_14 > 0 THEN CAST(DATE '2026-10-29' + CAST(ceil((next_round - s1029) / per_day_14) AS INTEGER) AS DATE) END AS reach_date_14
FROM m
WHERE per_day_14 > 0 AND (next_round - s1029) / per_day_14 <= 40
ORDER BY reach_date_14;

-- Alex Kly, daily
SELECT observed_at::date AS dy, max(subscribers) AS subs
FROM channel_stats WHERE channel_id = 'UCvgSyOl0NdnpBEYF7fX7Y_A' AND observed_at >= '2026-10-01'
GROUP BY 1 ORDER BY 1;
