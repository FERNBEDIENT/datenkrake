create temp table l as select v.*, c.title ch from videos v join channels c on c.id=v.channel_id where not is_short and published_at >= '2026-05-25';
select count(*) n, sum(was_livestream::int) flagged, round(100*avg(was_livestream::int),1) pct, count(*) filter (where was_livestream and duration_s<3600) under1h, median(duration_s/60) filter (where was_livestream and duration_s<3600) med_min from l;
select count(*) from (select channel_id from l group by 1 having bool_and(was_livestream) and count(*)>=1);
select ch, count(*) n, sum(was_livestream::int) f from l group by 1 having bool_and(was_livestream) order by n desc;
select ch, count(*) n, sum(was_livestream::int) f from l where ch='WeLoveTech' group by 1;
-- before 2026-05-25: share flagged among long-form uploads of same channels (discovery quirk check)
select year(published_at) y, round(100*avg(was_livestream::int),1) pct, count(*) from videos where not is_short and published_at>='2023-01-01' group by 1 order by 1;
-- flagged under 1h: published at round times (premieres scheduled on :00/:30)?
select round(100*avg((minute(published_at) in (0,30) and second(published_at)<60)::int),1) pct_round, count(*) from l where was_livestream and duration_s<3600;
select round(100*avg((minute(published_at) in (0,30))::int),1), count(*) from l where not was_livestream;
