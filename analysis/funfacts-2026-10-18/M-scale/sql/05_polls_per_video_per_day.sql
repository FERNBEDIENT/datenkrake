-- video_stats rows per day and per polled video, by month. Excludes ramp-up (< 2026-06-09),
-- the blackout days 2026-08-07..2026-08-15 and the partial export day.
with d as (
  select date_trunc('day', observed_at)::date as d, count(*) as polls, count(distinct video_id) as videos
  from video_stats
  where observed_at >= '2026-06-09' and observed_at < '2026-10-18'
    and not (observed_at >= '2026-08-07' and observed_at < '2026-08-16')
  group by 1)
select month(d) as month, count(*) as days, round(avg(polls)) as polls_per_day,
       round(avg(videos)) as videos_per_day, round(avg(polls)/avg(videos), 1) as polls_per_video
from d group by 1 order by 1;
-- warm tier (hourly on paper), observed rate in October
with s as (
  select s.video_id, count(*) as n from video_stats s join videos v on v.id = s.video_id
  where v.poll_tier = 'warm' and s.observed_at >= '2026-10-01' and s.observed_at < '2026-10-18' group by 1)
select count(*) as warm_videos, round(median(n)/17.0, 2) as median_polls_per_day,
       round(24 / (median(n)/17.0), 1) as hours_between_polls from s;
