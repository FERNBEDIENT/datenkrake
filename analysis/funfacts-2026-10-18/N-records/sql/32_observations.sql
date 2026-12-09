-- Most observed video (video_stats rows) and the channel-day with the most channel_stats rows
(select 'video rows' kind, s.video_id id, c.title channel, v.title, count(*) n, null::date as obs_day
 from video_stats s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id group by all order by n desc limit 4)
union all
(select 'channel day rows', s.channel_id, c.title, null, count(*), s.observed_at::date
 from channel_stats s join channels c on c.id=s.channel_id group by all order by 5 desc limit 4);
