create temp table a as select v.channel_id, a.video_id, (a.data->>'$.paretoTopDecilePctOfLikes')::double p, (a.data->>'$.commentCount')::int n, (a.data->>'$.totalLikes')::int tl, a.generated_at from analysis_comments_video a join videos v on v.id=a.video_id;
select count(*), count(p) from a;
select count(*) n, count(distinct channel_id) ch, median(p), quantile_cont(p,0.1), quantile_cont(p,0.9) from a where n>=50;
select c.title, count(*) n, median(p) from a join channels c on c.id=a.channel_id where a.n>=50 group by 1 order by 3 desc;
-- channel-level median of medians
select median(m) from (select channel_id, median(p) m from a where n>=50 group by 1);
-- scale: is p in percent? check sample
select p, n, tl from a where n>=50 limit 5;
select min(generated_at), max(generated_at) from a;
