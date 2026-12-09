-- daily max subscribers for the two channels
create temp table d as select c.title, date_trunc('day', observed_at) d, max(subscribers) s, min(subscribers) smin from channel_stats cs join channels c on c.id=cs.channel_id where c.title in ('Tipps, Tests & News','Spiel und Zeug') group by 1,2;
select * from d where d in ('2026-06-19','2026-06-20','2026-09-29','2026-09-30','2026-10-01','2026-10-02','2026-10-18') order by d, title;
-- first poll where tipps > spiel (same observed minute, nearest)
with t as (select observed_at, subscribers s from channel_stats where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw'), z as (select observed_at, subscribers s from channel_stats where channel_id='UCM1jNA8DM90LE4ywxBe8RmA')
select t.observed_at, t.s ts, (select z.s from z where z.observed_at<=t.observed_at order by z.observed_at desc limit 1) zs from t where t.observed_at between '2026-09-29' and '2026-10-03' and t.s > (select z.s from z where z.observed_at<=t.observed_at order by z.observed_at desc limit 1) order by 1 limit 3;
-- any time before Oct where tipps > spiel?
with t as (select date_trunc('day',observed_at) d, max(subscribers) s from channel_stats where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw' group by 1), z as (select date_trunc('day',observed_at) d, max(subscribers) s from channel_stats where channel_id='UCM1jNA8DM90LE4ywxBe8RmA' group by 1)
select min(t.d) first_day_ahead, count(*) days_ahead from t join z using(d) where t.s>z.s;
-- is Spiel und Zeug the biggest on June 19? ranking
select c.title, max(subscribers) s from channel_stats cs join channels c on c.id=cs.channel_id where observed_at::date='2026-06-19' group by 1 order by 2 desc limit 4;
select c.title, max(subscribers) s from channel_stats cs join channels c on c.id=cs.channel_id where observed_at::date='2026-10-18' group by 1 order by 2 desc limit 4;
-- growth: daily max on 06-19 vs 10-18, all channels; also 06-20 start
with a as (select channel_id, max(subscribers) s from channel_stats where observed_at::date='2026-06-19' group by 1), b as (select channel_id, max(subscribers) s from channel_stats where observed_at::date='2026-10-18' group by 1),
a2 as (select channel_id, max(subscribers) s from channel_stats where observed_at::date='2026-06-20' group by 1)
select count(a.channel_id) n19, count(a2.channel_id) n20, sum(b.s-a.s) gain19, sum(b.s-a2.s) gain20, sum(case when b.channel_id='UC-5KmnMSdcO0w1ignxi4Ofw' then b.s-a.s end) tipps19, sum(case when b.channel_id='UC-5KmnMSdcO0w1ignxi4Ofw' then b.s-a2.s end) tipps20 from b left join a using(channel_id) left join a2 using(channel_id);
-- channels with negative growth?
with a as (select channel_id, max(subscribers) s from channel_stats where observed_at::date='2026-06-20' group by 1), b as (select channel_id, max(subscribers) s from channel_stats where observed_at::date='2026-10-18' group by 1)
select c.title, a.s, b.s, b.s-a.s g from b join a using(channel_id) join channels c on c.id=channel_id order by g desc limit 5;
select min(observed_at) from channel_stats group by channel_id order by 1 desc limit 3;
