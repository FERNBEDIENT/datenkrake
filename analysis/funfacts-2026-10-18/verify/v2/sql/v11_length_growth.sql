create temp table lv as select channel_id, published_at, duration_s/60.0 m, row_number() over (partition by channel_id order by published_at) rn, count(*) over (partition by channel_id) n, was_livestream from videos where not is_short and duration_s is not null;
select c.title, any_value(n) n, median(case when rn<=50 then m end) first50, median(case when rn>n-50 then m end) last50, median(case when rn>n-50 then m end)/median(case when rn<=50 then m end) ratio, min(published_at) first_pub, max(case when rn=50 then published_at end) p50, min(case when rn>n-50 then published_at end) last50_from
 from lv join channels c on c.id=lv.channel_id group by 1 having any_value(n)>=100 order by ratio desc limit 8;
select year(published_at) y, count(*), median(m), sum(was_livestream::int) live from lv where channel_id='UCaI0fhScgG93rrjX0J5hr9w' group by 1 order by 1;
-- 2016-17 SmarthomeAssistent: shorts misflagged? count of <=60s
select count(*) filter (where is_short) sh, count(*) filter (where duration_s<=120 and not is_short) under2 from videos where channel_id='UCaI0fhScgG93rrjX0J5hr9w' and published_at<'2017-09-01';
