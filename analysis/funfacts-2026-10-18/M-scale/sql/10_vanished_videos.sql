-- hot/warm videos that have not been polled in the 24 h before the export, i.e. stopped answering.
select v.id, c.title as channel, v.title, v.is_short, v.published_at, v.last_polled_at,
       round(epoch(v.last_polled_at - v.published_at)/3600.0, 1) as hours_polled_after_publish,
       (select count(*) from video_stats s where s.video_id = v.id) as polls,
       (select max(views) from video_stats s where s.video_id = v.id) as max_views
from videos v join channels c on c.id = v.channel_id
where v.poll_tier in ('hot','warm') and v.last_polled_at < timestamp '2026-10-18 22:08:04' - interval 24 hour
order by hours_polled_after_publish;
select count(*) as silent_hot_warm, (select count(*) from videos where poll_tier in ('hot','warm')) as hot_warm
from videos where poll_tier in ('hot','warm') and last_polled_at < timestamp '2026-10-18 22:08:04' - interval 24 hour;
-- the double upload
select video_id, title, first_seen_at, last_seen_at from video_titles
where video_id in ('wt7e0ZS3-H4', '_Qh0rw4C0Nk') order by first_seen_at;
