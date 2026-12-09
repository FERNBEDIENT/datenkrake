-- A020: daily max subscribers, ranks, simon42 vs WeLoveTech vs c't 3003
create temp table d as select c.title, cast(observed_at as date) d, max(subscribers) s from channel_stats cs join channels c on c.id=cs.channel_id group by 1,2;
select title, d, s from d where title in ('simon42','WeLoveTech','c''t 3003','Tipps, Tests & News','SmarthomeAssistent','haus:automation') and d in ('2026-06-08','2026-06-19','2026-06-20','2026-09-03','2026-09-04','2026-09-05','2026-10-03','2026-10-04','2026-10-05','2026-10-18') order by d, s desc;
with r as (select title, d, s, rank() over (partition by d order by s desc) rk from d)
select d, rk, s from r where title='simon42' and d in ('2026-05-26','2026-06-08','2026-06-19','2026-06-20','2026-07-15','2026-09-03','2026-09-05','2026-10-03','2026-10-05','2026-10-18') order by d;
-- top 6 on 2026-06-20 and 2026-10-18
with r as (select title, d, s, rank() over (partition by d order by s desc) rk from d) select * from r where d in ('2026-06-20','2026-10-18') and rk<=6 order by d, rk;
-- last date simon42 was below WeLoveTech / c't
select max(a.d) filter (where a.s <= b.s) last_not_ahead_wlt from d a join d b on a.d=b.d where a.title='simon42' and b.title='WeLoveTech';
select max(a.d) filter (where a.s <= b.s) last_not_ahead_ct from d a join d b on a.d=b.d where a.title='simon42' and b.title='c''t 3003';
