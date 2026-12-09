-- M167: videos held vs channel_stats.video_count (latest)
create temp table l as select channel_id, arg_max(video_count, observed_at) vc, max(observed_at) t from channel_stats where video_count is not null group by 1;
create temp table h as select channel_id, count(*) held from videos group by 1;
select sum(vc) listed, sum(held) held, count(*) filter (where held>=vc) complete, count(*) filter (where held=vc) exact, count(*) filter (where held<vc) short from l join h using(channel_id);
select c.title, vc, held, held-vc diff from l join h using(channel_id) join channels c on c.id=l.channel_id where held<>vc order by diff;
