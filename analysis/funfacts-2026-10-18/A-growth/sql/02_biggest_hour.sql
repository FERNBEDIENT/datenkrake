-- Biggest one-hour view gain of a single video.
-- Window = from one poll to the first poll at least 55 min later, kept only if that
-- span is at most 75 min; gain normalised to 60 min. Zero rows (field missing) dropped.
-- Excludes ramp-up (start before 2026-06-08) and anything touching the blackout
-- 2026-08-07 00:00 .. 2026-08-15 14:00. One row per video (its best hour).
with s as (select video_id, observed_at, views from video_stats where views > 0),
w as (
  select a.video_id, a.observed_at t0, b.observed_at t1, a.views v0, b.views v1,
         (b.views - a.views) * 3600.0 / epoch(b.observed_at - a.observed_at) as per_hour
  from s a asof join s b
    on a.video_id = b.video_id and b.observed_at >= a.observed_at + interval 55 minute
  where epoch(b.observed_at - a.observed_at) <= 75*60
    and a.observed_at >= timestamp '2026-06-08'
    and not (a.observed_at < timestamp '2026-08-15 14:00' and b.observed_at > timestamp '2026-08-07 00:00')
),
best as (select *, row_number() over (partition by video_id order by per_hour desc) rn from w)
select b.video_id, c.title as channel, v.title, v.is_short, v.published_at,
       b.t0, b.t1, b.v0, b.v1, round(b.per_hour) as views_per_hour,
       round(epoch(b.t0 - v.published_at)/3600, 1) as age_h_at_start
from best b join videos v on v.id = b.video_id join channels c on c.id = v.channel_id
where rn = 1
order by views_per_hour desc
limit 15;
