select cc.video_id, c.title ch, cc.total_fetched from comment_counts cc join videos v on v.id=cc.video_id join channels c on c.id=v.channel_id order by total_fetched desc limit 3
;
-- comments per 1000 views, hot+warm, >=1000 views
select cc.video_id, c.title ch, v.poll_tier, cc.total_fetched, l.views, 1000.0*cc.total_fetched/l.views r, v.published_at, v.is_short from comment_counts cc join videos v on v.id=cc.video_id join channels c on c.id=v.channel_id join video_stats_latest l on l.video_id=v.id
where v.poll_tier in ('hot','warm') and l.views>=1000 order by r desc limit 4
;
-- same, any tier
select cc.video_id, v.poll_tier, cc.total_fetched, l.views, 1000.0*cc.total_fetched/l.views r from comment_counts cc join videos v on v.id=cc.video_id join video_stats_latest l on l.video_id=v.id
where l.views>=1000 order by r desc limit 4
;
select video_id, count(*) n from video_stats group by 1 order by n desc limit 3
;
select poll_tier, last_polled_at from videos where id='VDdIIwX_ayg'
;
select channel_id, observed_at::date d, count(*) n from channel_stats group by all order by n desc limit 3
;
select v.id, c.title ch, v.title, v.published_at, v.is_short, v.last_polled_at, l.views, cc.total_fetched, cc.last_fetched_at from videos v join channels c on c.id=v.channel_id join video_stats_latest l on l.video_id=v.id join comment_counts cc on cc.video_id=v.id where v.id in ('giVT1Cn5968','sDEQaKxgjBk','06kK3Cs0dnI')
;
-- any tier, but only videos older than one year at last poll (views near flat)
select cc.video_id, c.title ch, v.poll_tier, v.published_at, cc.total_fetched, l.views, 1000.0*cc.total_fetched/l.views r from comment_counts cc join videos v on v.id=cc.video_id join channels c on c.id=v.channel_id join video_stats_latest l on l.video_id=v.id
where l.views>=1000 and v.published_at < l.observed_at - interval 365 day order by r desc limit 3
