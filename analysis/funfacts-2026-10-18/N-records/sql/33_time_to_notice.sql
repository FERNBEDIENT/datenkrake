-- How long it took us to notice a new video: first_seen_at - published_at, for videos published
-- inside the window and after their channel was onboarded (channels.first_seen_at).
-- Blackout 2026-08-07 00:00 .. 2026-08-15 14:00 shown in its own column.
with g as (
  select v.id, v.channel_id, v.title, v.published_at, v.first_seen_at, v.is_short, v.was_livestream,
    (epoch(v.first_seen_at) - epoch(v.published_at)) / 60.0 as lag_min,
    v.published_at between timestamp '2026-08-07' and timestamp '2026-08-15 14:00' as in_blackout
  from videos v join channels c on c.id = v.channel_id
  where v.published_at >= timestamp '2026-05-25' and v.published_at >= c.first_seen_at)
(select 'longest' kind, g.id, c.title channel, g.title, g.published_at, g.first_seen_at, round(g.lag_min/60/24,1) lag_days, round(g.lag_min,2) lag_min, g.is_short, g.in_blackout
 from g join channels c on c.id=g.channel_id order by g.lag_min desc limit 6)
union all
(select 'longest outside blackout', g.id, c.title, g.title, g.published_at, g.first_seen_at, round(g.lag_min/60/24,1), round(g.lag_min,2), g.is_short, g.in_blackout
 from g join channels c on c.id=g.channel_id where not g.in_blackout order by g.lag_min desc limit 4)
union all
(select 'shortest (>= 0)', g.id, c.title, g.title, g.published_at, g.first_seen_at, round(g.lag_min/60/24,1), round(g.lag_min,2), g.is_short, g.in_blackout
 from g join channels c on c.id=g.channel_id where g.lag_min >= 0 order by g.lag_min asc limit 4)
union all
(select 'negative (seen before publish)', null, null, count(*)::varchar, null, null, null, min(g.lag_min), null, null
 from g where g.lag_min < 0)
union all
(select 'n', null, null, count(*)::varchar, null, null, null, median(g.lag_min), null, null from g);
