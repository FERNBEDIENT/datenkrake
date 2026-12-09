-- Videos we hold per channel vs. the channel's latest video_count from YouTube.
with l as (select channel_id, arg_max(video_count, observed_at) as yt_count from channel_stats group by 1),
h as (select channel_id, count(*) as held from videos group by 1)
select sum(yt_count) as youtube_count, sum(held) as held,
       count(*) filter (where held >= yt_count) as channels_complete_or_more,
       count(*) filter (where held = yt_count) as channels_exact,
       count(*) filter (where held < yt_count) as channels_short,
       count(*) as channels
from l join h using (channel_id);
with l as (select channel_id, arg_max(video_count, observed_at) as yt_count from channel_stats group by 1),
h as (select channel_id, count(*) as held from videos group by 1)
select c.title, yt_count, held, held - yt_count as diff from l join h using (channel_id)
join channels c on c.id = l.channel_id where held <> yt_count order by diff;
