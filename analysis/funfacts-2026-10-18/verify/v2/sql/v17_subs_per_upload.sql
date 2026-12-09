with a as (select channel_id, max(subscribers) s from channel_stats where observed_at::date='2026-06-19' group by 1),
 b as (select channel_id, max(subscribers) s from channel_stats where observed_at::date='2026-10-18' group by 1),
 u as (select channel_id, count(*) up, sum(is_short::int) sh from videos where published_at>='2026-06-19' and published_at<'2026-10-18 22:08' group by 1)
select c.title, a.s s0, b.s s1, b.s-a.s gain, up, sh, round((b.s-a.s)/up,1) per_up from a join b using(channel_id) join u using(channel_id) join channels c on c.id=channel_id where up>=10 order by per_up desc;
