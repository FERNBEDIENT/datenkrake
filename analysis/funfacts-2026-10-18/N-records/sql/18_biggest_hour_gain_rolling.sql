-- Second angle on the biggest hour: views gained over a full 60 minutes.
-- For each poll at t, take the last poll at or before t - 1 h (ASOF join); that poll must be
-- within 15 min of t - 1 h. Same exclusions as 17 (views > 0, ramp-up, blackout).
with s as (select video_id, observed_at, views from video_stats
           where views > 0 and observed_at >= timestamp '2026-06-08'),
b as (select video_id, observed_at + interval 1 hour as t1, observed_at as t0, views as v0 from s),
j as (
  select s.video_id, b.t0, s.observed_at t1, b.v0, s.views v1
  from s asof join b on s.video_id = b.video_id and s.observed_at >= b.t1
  where b.t0 >= s.observed_at - interval 75 minute
    and not (b.t0 < timestamp '2026-08-15 14:00' and s.observed_at > timestamp '2026-08-07 00:00'))
select j.video_id, c.title channel, v.title, v.published_at, j.t0, j.t1, j.v0, j.v1, j.v1 - j.v0 gain
from j join videos v on v.id=j.video_id join channels c on c.id=v.channel_id
qualify row_number() over (partition by j.video_id order by j.v1 - j.v0 desc) = 1
order by gain desc limit 10;
