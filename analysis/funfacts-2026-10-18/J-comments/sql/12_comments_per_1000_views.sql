-- Collected comments per 1000 views, long-form uploads published 2026-08-24 .. 2026-10-03 (after the view-count change),
-- views fresh (last_polled_at >= 2026-10-17, hot/warm), comments fetched in the October sprint.
with base as (
 select ch.title ct, v.id, v.title, cc.total_fetched, s.views, 1000.0*cc.total_fetched/s.views cpk
 from videos v join channels ch on ch.id=v.channel_id join comment_counts cc on cc.video_id=v.id join video_stats_latest s on s.video_id=v.id
 where v.published_at >= '2026-08-24' and v.published_at < '2026-10-04' and v.last_polled_at >= '2026-10-17' and v.poll_tier in ('hot','warm')
   and not cc.comments_disabled and cc.last_fetched_at >= '2026-10-05' and s.views >= 1000 and not v.is_short)
select ct, count(*) n, round(median(cpk),2) median_cpk, sum(total_fetched) n_comments, sum(views) n_views,
  round(1000.0*sum(total_fetched)/sum(views),2) pooled_cpk
from base group by 1 having count(*) >= 3 order by median_cpk;
