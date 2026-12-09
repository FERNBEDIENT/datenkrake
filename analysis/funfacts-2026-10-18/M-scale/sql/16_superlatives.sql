-- Most observed video
select l.video_id, c.title as channel, v.title, l.n_obs, v.published_at, v.poll_tier
from video_stats_latest l join videos v on v.id = l.video_id join channels c on c.id = v.channel_id
order by n_obs desc limit 3;
-- snapshots per video
select median(n_obs) as median_obs, round(avg(n_obs),1) as mean_obs, max(n_obs) as max_obs from video_stats_latest;
-- busiest day, quietest full day outside ramp-up/blackout
with d as (select date_trunc('day', observed_at)::date as d, count(*) as n from video_stats group by 1)
select 'busiest' as k, * from (select * from d order by n desc limit 1)
union all
select 'quietest_clean', * from (select * from d where d >= '2026-06-09' and d < '2026-10-18'
   and not (d >= '2026-08-07' and d <= '2026-08-15') order by n limit 1)
union all
select 'quietest_since_aug16', * from (select * from d where d >= '2026-08-16' and d < '2026-10-18' order by n limit 1);
-- channel_stats per channel per day (clean days)
with d as (select channel_id, date_trunc('day', observed_at) as d, count(*) as n from channel_stats
  where observed_at >= '2026-06-09' and observed_at < '2026-10-18'
    and not (observed_at >= '2026-08-07' and observed_at < '2026-08-16') group by all)
select median(n) as median_polls_per_channel_day, max(n) as max_polls_per_channel_day from d;
-- most edited description
select d.video_id, c.title as channel, v.title, count(*) as versions
from video_descriptions d join videos v on v.id = d.video_id join channels c on c.id = v.channel_id
group by all order by versions desc limit 3;
-- share of videos whose description never changed (all videos with a description row)
select round(avg((n = 1)::int), 3) as share_unchanged, count(*) as videos
from (select video_id, count(*) as n from video_descriptions group by 1);
-- thumbnails
select sum(bytes)::BIGINT as total_bytes, round(sum(bytes)/1e9, 2) as gb, count(*) as thumbnails, median(bytes) as median_bytes from thumbnails;
select t.video_id, c.title as channel, v.title, t.bytes, t.width, t.height
from thumbnails t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id order by t.bytes desc limit 1;
select width || 'x' || height as res, count(*) as n, round(count(*) / sum(count(*)) over (), 3) as share
from thumbnails group by 1 order by 2 desc limit 3;
-- extra title versions per day
select count(*) - count(distinct video_id) as extra_titles,
       round((count(*) - count(distinct video_id)) / 146.08, 1) as per_day from video_titles;
-- caption segments per minute of observation
select round(count(*) / (146.08 * 1440), 1) as segments_per_observed_minute from transcript_segments;
-- days since start
select min(observed_at) as start_at,
       round(epoch(timestamp '2026-10-18 22:08:04.707739' - min(observed_at))/86400.0, 2) as days
from channel_stats;
