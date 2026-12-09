-- A001: kiu5DGCIEBw views and likes around 24 Aug and at last poll
select v.id, v.title, c.title ch, v.published_at, v.poll_tier, v.last_polled_at, v.is_short, v.duration_s, v.was_livestream from videos v join channels c on c.id=v.channel_id where v.id='kiu5DGCIEBw';
select date_trunc('day',observed_at) d, min(views) minv, max(views) maxv, min(likes) minl, max(likes) maxl, count(*) n from video_stats where video_id='kiu5DGCIEBw' and observed_at between '2026-08-15' and '2026-10-19' group by 1 order by 1;
select * from video_stats where video_id='kiu5DGCIEBw' order by observed_at desc limit 3;
select * from video_stats where video_id='kiu5DGCIEBw' and observed_at < '2026-08-25' order by observed_at desc limit 3;
-- views of other Alex Kly videos for comparison
select v.id, v.title, l.views, l.likes, l.observed_at from video_stats_latest l join videos v on v.id=l.video_id join channels c on c.id=v.channel_id where c.title ilike '%Kly%' order by l.views desc limit 5
