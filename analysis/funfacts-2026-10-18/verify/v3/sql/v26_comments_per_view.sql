-- J111: comments collected per 1000 views, long-form 2026-08-24..2026-10-03
create temp table t as select v.id, c.title ch, cc.total_fetched com, cc.last_fetched_at, cc.comments_disabled, l.views, l.observed_at, v.last_polled_at, v.published_at
from videos v join channels c on c.id=v.channel_id left join comment_counts cc on cc.video_id=v.id left join video_stats_latest l on l.video_id=v.id
where not v.is_short and v.published_at >= '2026-08-24' and v.published_at < '2026-10-04';
select ch, count(*) n, sum(com) com, sum(views) vw, round(1000*sum(com)/sum(views),2) per1000, round(median(1000*com/views),2) med, min(last_fetched_at) lf_min, max(last_fetched_at) lf_max, min(observed_at) obs_min
from t group by 1 having count(*)>=5 order by per1000;
select id, com, views, last_fetched_at, comments_disabled, published_at from t where ch='Tipps, Tests & News' order by published_at;
