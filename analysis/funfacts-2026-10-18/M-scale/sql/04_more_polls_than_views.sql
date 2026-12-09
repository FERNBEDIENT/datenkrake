-- Videos we polled more often than YouTube's highest view count for them.
with m as (select video_id, max(views) as max_views, count(*) as polls from video_stats group by 1)
select count(*) filter (where polls > max_views and max_views > 0) as videos_more_polls_than_views,
       count(*) as videos,
       round(count(*) filter (where polls > max_views and max_views > 0) / count(*), 3) as share
from m;
with m as (select video_id, max(views) as max_views, count(*) as polls from video_stats group by 1)
select m.video_id, c.title as channel, v.title, v.duration_s, v.was_livestream, polls, max_views
from m join videos v on v.id = m.video_id join channels c on c.id = v.channel_id
where polls > max_views and max_views > 0 order by polls - max_views desc limit 10;
with m as (select video_id, max(views) as max_views, count(*) as polls from video_stats group by 1)
select c.title, count(*) as n from m join videos v on v.id = m.video_id join channels c on c.id = v.channel_id
where polls > max_views and max_views > 0 group by 1 order by 2 desc limit 5;
