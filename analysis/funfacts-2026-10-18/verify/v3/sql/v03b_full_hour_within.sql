create temp table t as select id, channel_id, year(published_at) y, minute(published_at) mi, second(published_at) s from videos where not is_short;
-- second distribution within minute 0 vs minute 1 vs minute 30 in 2024
select mi, count(*) n, round(avg(s),1) avg_s from t where y=2024 and mi in (0,1,2,15,30,59) group by 1 order by 1;
-- within channel: channels with >=20 long videos in 2016-2019 and in 2024-2026
with a as (select channel_id, case when y between 2015 and 2019 then 'early' when y>=2024 then 'late' end per, minute(make_timestamp(2000,1,1,0,mi,0))=0 m0 from t)
select c.title, per, count(*), round(100*avg(m0::int),1) pct from a join channels c on c.id=a.channel_id where per is not null
 and channel_id in (select channel_id from a where per='early' group by 1 having count(*)>=20 intersect select channel_id from a where per='late' group by 1 having count(*)>=20)
group by all order by 1,2;
