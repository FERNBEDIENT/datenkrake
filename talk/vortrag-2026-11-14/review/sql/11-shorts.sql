-- shorts: uploads per Berlin year, Shorts vs long-form, 39 channels; first year with more Shorts; Shorts share per channel
SELECT year(pub_berlin) AS yr, sum(is_short::int) AS shorts, sum((NOT is_short)::int) AS long_form,
       sum((NOT is_short AND was_livestream)::int) AS long_live_or_premiere
FROM vv GROUP BY 1 ORDER BY 1;
-- years with more Shorts than long-form videos
WITH y AS (SELECT year(pub_berlin) AS yr, sum(is_short::int) s, sum((NOT is_short)::int) l FROM vv GROUP BY 1)
SELECT yr, s, l FROM y WHERE s > l ORDER BY yr;
-- same period (1 Jan to 30 Oct) 2025 vs 2026, long side with and without livestreams/premieres
SELECT year(pub_berlin) AS yr, sum(is_short::int) AS shorts, sum((NOT is_short AND NOT was_livestream)::int) AS long_no_live,
       sum((NOT is_short)::int) AS long_all
FROM vv WHERE month(pub_berlin) * 100 + day(pub_berlin) <= 1030 AND year(pub_berlin) IN (2025, 2026) GROUP BY 1 ORDER BY 1;
-- Shorts share per channel (channels with >= 20 videos), room channels marked
SELECT key, count(*) AS videos, sum(is_short::int) AS shorts, round(sum(is_short::int) / count(*), 4) AS share,
       key IN ('alex_kly','flotomation','haus_automation','jan_poertner','richard_polzer','simon42','smart_home_more',
              'smarterkram','smarthome_yourself','smartrev','smartzeug','spiel_und_zeug','t_flow','tristan','verdrahtet') AS in_room
FROM vv GROUP BY key HAVING count(*) >= 20 ORDER BY share DESC LIMIT 8;
