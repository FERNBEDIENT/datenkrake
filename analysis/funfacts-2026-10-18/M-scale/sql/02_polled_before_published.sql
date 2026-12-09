-- Videos the collector saw (and polled) more than an hour before their published_at.
with pre as (
  select v.id, v.first_seen_at, v.published_at,
         count(s.video_id) as pre_polls, max(s.views) as max_pre_views
  from videos v join video_stats s on s.video_id = v.id and s.observed_at < v.published_at
  where v.first_seen_at < v.published_at - interval 1 hour
  group by all)
select count(*) as videos_seen_early,
       count(*) filter (where max_pre_views = 0) as videos_zero_views_before_publish,
       sum(pre_polls) filter (where max_pre_views = 0) as polls_at_zero_before_publish
from pre;
with pre as (
  select v.id, c.title as channel, v.title, v.first_seen_at, v.published_at,
         round(epoch(v.published_at - v.first_seen_at)/86400.0, 1) as lead_days,
         count(s.video_id) as pre_polls, max(s.views) as max_pre_views
  from videos v join channels c on c.id = v.channel_id
  join video_stats s on s.video_id = v.id and s.observed_at < v.published_at
  where v.first_seen_at < v.published_at - interval 1 hour
  group by all)
select * from pre order by lead_days desc limit 5;
-- channels with zero-view pre-publish polling
with pre as (
  select v.id, v.channel_id, max(s.views) as max_pre_views
  from videos v join video_stats s on s.video_id = v.id and s.observed_at < v.published_at
  where v.first_seen_at < v.published_at - interval 1 hour group by all)
select c.title, count(*) as videos from pre join channels c on c.id = pre.channel_id
where max_pre_views = 0 group by 1 order by 2 desc limit 5;
