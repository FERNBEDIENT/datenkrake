-- Subscribers today (latest channel_stats row) per video (latest video_count), plus hours of video.
with l as (select channel_id, arg_max(subscribers, observed_at) subs, arg_max(video_count, observed_at) vc, max(observed_at) obs_at from channel_stats group by 1),
h as (select channel_id, count(*) nv, round(sum(duration_s)/3600.0,1) hrs from videos group by 1)
select c.title, c.id, subs, vc, nv, round(subs/vc,1) subs_per_video, hrs, obs_at
from l join h using (channel_id) join channels c on c.id=l.channel_id order by subs_per_video desc
