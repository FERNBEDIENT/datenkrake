-- A067 / A131: subscriber change 2026-06-19 .. latest, daily maxima
create temp table dd as select channel_id, observed_at::date d, max(subscribers) s, min(subscribers) smin from channel_stats where subscribers is not null group by 1,2;
create temp table g as select channel_id, max(s) filter (where d='2026-06-19') s0, max(s) filter (where d=(select max(d) from dd)) s1, max(s) filter (where d between '2026-06-19' and '2026-10-18') smax from dd group by 1;
select c.title, s0, s1, smax, round(100*(s1-s0)/s0,1) pct,
 (select count(*) from videos v where v.channel_id=g.channel_id and v.published_at>='2026-06-19') ups,
 (select count(*) from videos v where v.channel_id=g.channel_id and v.published_at>='2026-06-19' and v.is_short) shorts
from g join channels c on c.id=g.channel_id where s0>=10000 or c.title in ('Steuer dein Leben') order by pct desc;
select min(observed_at) from channel_stats where channel_id='UCKubwNhhZgd7tn9K8VdwxkQ' and subscribers>=100000;
select observed_at, subscribers from channel_stats where channel_id='UCKubwNhhZgd7tn9K8VdwxkQ' and observed_at between '2026-07-11 10:00' and '2026-07-11 13:00' order by 1;
select d, s, smin from dd where channel_id='UC6tOdC66bmw1PTYZ9Mxup0g' and (d in ('2026-06-19','2026-07-15','2026-08-15','2026-09-15','2026-10-18') ) order by d;
;
select c.title, s0, s1, (select count(*) from videos v where v.channel_id=g.channel_id and v.published_at>='2026-06-19') ups from g join channels c on c.id=g.channel_id where s1<=s0 order by ups desc;
