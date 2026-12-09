-- Most comments collected on one video (comment_counts.total_fetched = our fetch coverage),
-- and most collected comments per 1 000 views among videos in the polled tiers (hot, warm),
-- views = max observed, min 1 000 views.
with m as (select video_id, max(views) as maxviews from video_stats group by 1)
(select 'most collected' kind, cc.video_id, c.title channel, v.title, cc.total_fetched, m.maxviews,
   round(1000.0*cc.total_fetched/nullif(m.maxviews,0),1) per_1000, v.poll_tier
 from comment_counts cc join videos v on v.id=cc.video_id join channels c on c.id=v.channel_id left join m on m.video_id=cc.video_id
 order by cc.total_fetched desc nulls last limit 5)
union all
(select 'per 1000 views', cc.video_id, c.title, v.title, cc.total_fetched, m.maxviews,
   round(1000.0*cc.total_fetched/m.maxviews,1), v.poll_tier
 from comment_counts cc join videos v on v.id=cc.video_id join channels c on c.id=v.channel_id join m on m.video_id=cc.video_id
 where v.poll_tier in ('hot','warm') and m.maxviews >= 1000
 order by cc.total_fetched::double/m.maxviews desc limit 5);
