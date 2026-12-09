SET TimeZone='UTC';
select year(published_at) y, count(*) n, sum((not is_short)::int) lf, sum(is_short::int) sh, count(distinct channel_id) ch from videos where (published_at >= '2025-01-01' and published_at < '2025-10-18 22:08:04') or (published_at >= '2026-01-01' and published_at < '2026-10-18 22:08:04') group by 1 order by 1;
-- without pixeledi
select year(published_at) y, count(*) n, sum((not is_short)::int) lf, sum(is_short::int) sh from videos where channel_id<>'UCJyUUL1IvGZCMTKK_nAIINA' and ((published_at >= '2025-01-01' and published_at < '2025-10-18 22:08:04') or (published_at >= '2026-01-01' and published_at < '2026-10-18 22:08:04')) group by 1 order by 1;
-- shorts share per month
select strftime(published_at,'%Y-%m') m, count(*) n, round(100*avg(is_short::int),1) sh from videos where published_at>='2024-10-01' group by 1 order by 1;
-- first month >50%
select strftime(published_at,'%Y-%m') m, round(100*avg(is_short::int),1) sh from videos where published_at>='2019-01-01' group by 1 having avg(is_short::int)>0.5 order by 1 limit 3;
-- only channels active in both windows (published something in 2025 window)
with ch as (select channel_id from videos where published_at >= '2024-01-01' and published_at < '2025-01-01' group by 1)
select year(published_at) y, count(*) n, sum((not is_short)::int) lf from videos where channel_id in (select channel_id from ch) and ((published_at >= '2025-01-01' and published_at < '2025-10-18 22:08:04') or (published_at >= '2026-01-01' and published_at < '2026-10-18 22:08:04')) group by 1 order by 1;
-- top channel contributions to shorts increase
select c.title, sum(case when year(published_at)=2025 and is_short then 1 else 0 end) sh25, sum(case when year(published_at)=2026 and is_short then 1 else 0 end) sh26 from videos v join channels c on c.id=v.channel_id where (published_at >= '2025-01-01' and published_at < '2025-10-18 22:08:04') or (published_at >= '2026-01-01' and published_at < '2026-10-18 22:08:04') group by 1 order by sh26-sh25 desc limit 6;
