-- I104: latest subscribers vs videos in our table and YouTube's video_count
with s as (select channel_id, arg_max(subscribers, observed_at) subs, arg_max(video_count, observed_at) yt_vc, max(observed_at) last_obs from channel_stats group by 1),
v as (select channel_id, count(*) n, round(sum(duration_s)/3600.0,1) hrs, count(*) filter (where duration_s is null) no_dur, min(published_at) first_pub from videos group by 1)
select c.title, s.subs, s.yt_vc, v.n, v.hrs, v.no_dur, round(s.subs/v.n,1) subs_per_video, v.first_pub, s.last_obs from s join v using (channel_id) join channels c on c.id=channel_id order by subs_per_video limit 4;
with s as (select channel_id, arg_max(subscribers, observed_at) subs from channel_stats group by 1), v as (select channel_id, count(*) n from videos group by 1)
select c.title, s.subs, v.n, round(s.subs/v.n,1) from s join v using (channel_id) join channels c on c.id=channel_id order by 4 desc limit 3;
