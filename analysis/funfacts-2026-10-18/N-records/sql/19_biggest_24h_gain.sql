-- Biggest gain in views over 24 hours for one video.
-- For each poll at t, the last poll at or before t - 24 h (ASOF join), which must lie within 2 h of t - 24 h.
-- Exclusions: views > 0, no poll before 2026-06-08, the 24 h window does not touch the blackout.
with s as (select video_id, observed_at, views from video_stats
           where views > 0 and observed_at >= timestamp '2026-06-08'),
b as (select video_id, observed_at + interval 24 hour as t1, observed_at as t0, views as v0 from s),
j as (
  select s.video_id, b.t0, s.observed_at t1, b.v0, s.views v1
  from s asof join b on s.video_id = b.video_id and s.observed_at >= b.t1
  where b.t0 >= s.observed_at - interval 26 hour
    and not (b.t0 < timestamp '2026-08-15 14:00' and s.observed_at > timestamp '2026-08-07 00:00')),
best as (select * from j qualify row_number() over (partition by video_id order by v1 - v0 desc) = 1)
select best.video_id, c.title channel, v.title, v.published_at, t0, t1, v0, v1, v1 - v0 gain
from best join videos v on v.id=best.video_id join channels c on c.id=v.channel_id
order by gain desc limit 10;
