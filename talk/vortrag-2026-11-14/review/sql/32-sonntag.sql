-- sonntag: long videos (no Shorts) of the 39 channels by Berlin weekday; 3,5× Sunday vs Monday; fixed upload day since 2025
SELECT isodow(pub_berlin) AS dow, count(*) AS long_videos
FROM vv WHERE NOT is_short GROUP BY 1 ORDER BY 1;

SELECT count(*) AS n_long, min(pub_berlin) AS first, max(pub_berlin) AS last,
       round(sum((isodow(pub_berlin) = 7)::int) / sum((isodow(pub_berlin) = 1)::int), 4) AS sun_per_mon
FROM vv WHERE NOT is_short;

-- what the naive (UTC) weekday would give, to see whether the time zone matters
SELECT isodow(published_at) AS dow_utc, count(*) FROM vv WHERE NOT is_short GROUP BY 1 ORDER BY 1;

-- robustness 1: how many channels drive the Sunday count (top 8 channels on Sunday, all years)
SELECT key, count(*) AS sunday_long FROM vv WHERE NOT is_short AND isodow(pub_berlin) = 7
GROUP BY 1 ORDER BY 2 DESC LIMIT 8;

-- robustness 2: channel-weighted mean share per weekday (each channel counts once)
WITH c AS (
  SELECT key, isodow(pub_berlin) AS dow, count(*) AS n,
         count(*) / sum(count(*)) OVER (PARTITION BY key) AS sh
  FROM vv WHERE NOT is_short GROUP BY 1, 2
)
SELECT dow, round(100 * sum(sh) / 39, 1) AS mean_channel_share_pct FROM c GROUP BY 1 ORDER BY 1;

-- robustness 3: Sunday vs Monday per period, and livestreams/premieres in the count
SELECT CASE WHEN year(pub_berlin) < 2025 THEN 'bis 2024' ELSE 'ab 2025' END AS period,
       sum((isodow(pub_berlin) = 7)::int) AS sun, sum((isodow(pub_berlin) = 1)::int) AS mon,
       round(sum((isodow(pub_berlin) = 7)::int) / sum((isodow(pub_berlin) = 1)::int), 2) AS ratio
FROM vv WHERE NOT is_short GROUP BY 1 ORDER BY 1;
SELECT was_livestream, count(*) FROM vv WHERE NOT is_short GROUP BY 1;

-- channels with the most Sunday uploads as their top day (all years) vs. top day Monday
WITH c AS (
  SELECT key, isodow(pub_berlin) AS dow, count(*) AS n FROM vv WHERE NOT is_short GROUP BY 1, 2
), t AS (SELECT key, arg_max(dow, n) AS top_dow FROM c GROUP BY 1)
SELECT top_dow, count(*) AS channels FROM t GROUP BY 1 ORDER BY 1;

-- fixed upload day since 01.01.2025, channels with at least 15 long videos, in-room channels first
WITH c AS (
  SELECT key, isodow(pub_berlin) AS dow, count(*) AS n
  FROM vv WHERE NOT is_short AND pub_berlin >= TIMESTAMP '2025-01-01' GROUP BY 1, 2
), t AS (
  SELECT key, sum(n) AS videos, arg_max(dow, n) AS top_dow, max(n) AS top_n, round(max(n) / sum(n), 4) AS top_share
  FROM c GROUP BY 1
)
SELECT * FROM t WHERE videos >= 15
  AND key IN ('jan_poertner','smart_home_more','alex_kly','spiel_und_zeug','simon42','smartrev','smartzeug',
              't_flow','smarterkram','smarthome_yourself','tristan','verdrahtet','flotomation','haus_automation','richard_polzer')
ORDER BY top_share DESC;

-- ties: channels whose top weekday count is shared by another day
WITH c AS (
  SELECT key, isodow(pub_berlin) AS dow, count(*) AS n
  FROM vv WHERE NOT is_short AND pub_berlin >= TIMESTAMP '2025-01-01' GROUP BY 1, 2
)
SELECT key, max(n) AS top_n, count(*) FILTER (WHERE n = (SELECT max(n) FROM c c2 WHERE c2.key = c.key)) AS days_at_top
FROM c GROUP BY 1 HAVING days_at_top > 1;
