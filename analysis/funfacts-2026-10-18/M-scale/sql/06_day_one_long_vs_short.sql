-- Polling in the first 24 h after publish, for videos discovered within 1 h of publishing.
with s as (
  select s.video_id, v.is_short, s.observed_at, v.published_at,
         epoch(s.observed_at - lag(s.observed_at) over (partition by s.video_id order by s.observed_at)) as gap
  from video_stats s join videos v on v.id = s.video_id
  where v.published_at >= '2026-06-09' and v.published_at < '2026-10-17'
    and not (v.published_at >= '2026-08-06' and v.published_at < '2026-08-16')
    and v.first_seen_at < v.published_at + interval 1 hour)
select month(published_at) as month, is_short, count(distinct video_id) as videos,
       round(median(gap)/60, 1) as median_gap_min,
       round(count(*) / count(distinct video_id)) as polls_first_24h
from s where observed_at between published_at and published_at + interval 24 hour and gap is not null
group by all order by is_short, month;
-- since the blackout only
with s as (
  select s.video_id, v.is_short, s.observed_at, v.published_at,
         epoch(s.observed_at - lag(s.observed_at) over (partition by s.video_id order by s.observed_at)) as gap
  from video_stats s join videos v on v.id = s.video_id
  where v.published_at >= '2026-08-16' and v.published_at < '2026-10-17'
    and v.first_seen_at < v.published_at + interval 1 hour)
select is_short, count(distinct video_id) as videos, round(median(gap)/60, 1) as median_gap_min,
       round(count(*) / count(distinct video_id)) as polls_first_24h
from s where observed_at between published_at and published_at + interval 24 hour and gap is not null
group by all order by is_short;
