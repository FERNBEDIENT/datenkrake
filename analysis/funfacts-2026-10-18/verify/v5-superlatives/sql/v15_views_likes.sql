-- max views ever observed per video
create temp table mx as select video_id, max(views) mv, max(likes) ml, max(observed_at) last_obs from video_stats group by 1
;
select m.video_id, c.title ch, v.is_short, v.poll_tier, v.last_polled_at, v.published_at, m.mv, m.ml from mx m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id order by mv desc limit 4
;
select m.video_id, c.title ch, v.title, v.was_livestream, v.poll_tier, v.last_polled_at, v.published_at, m.mv from mx m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id where not v.is_short order by mv desc limit 4
;
select m.video_id, c.title ch, v.is_short, v.poll_tier, v.last_polled_at, v.published_at, m.mv from mx m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id where v.published_at >= '2026-05-25' order by mv desc limit 3
;
select m.video_id, c.title ch, v.title, v.poll_tier, v.last_polled_at, v.published_at, m.mv from mx m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id where v.published_at >= '2026-05-25' and not v.is_short order by mv desc limit 3
;
-- the max for kem6EjHg8Og: is it a spike or the latest?
select observed_at, views, likes from video_stats where video_id='kem6EjHg8Og' order by observed_at desc limit 3
;
select m.video_id, c.title ch, v.is_short, m.ml, m.mv from mx m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id order by ml desc nulls last limit 3
;
select m.video_id, c.title ch, v.title, m.ml, m.mv from mx m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id where not v.is_short order by ml desc nulls last limit 3
;
-- likes per view at latest poll with non-null likes and views>=10000
create temp table lp as select video_id, arg_max(views, observed_at) vw, arg_max(likes, observed_at) lk, max(observed_at) at_ from video_stats where likes is not null and views > 0 group by 1
;
select lp.video_id, c.title ch, v.title, v.is_short, lk, vw, round(100.0*lk/vw,2) pct, at_ from lp join videos v on v.id=lp.video_id join channels c on c.id=v.channel_id where vw >= 10000 order by pct desc limit 5
;
select lp.video_id, c.title ch, v.title, lk, vw, round(100.0*lk/vw,2) pct, at_ from lp join videos v on v.id=lp.video_id join channels c on c.id=v.channel_id where vw >= 10000 and not v.is_short order by pct desc limit 4
;
select count(*) from lp where vw>=10000
;
select observed_at, views, likes from video_stats where video_id='0TdeEhG05q0' order by observed_at desc limit 3
;
select count(*), min(observed_at), max(observed_at), min(views), max(views), min(likes), max(likes) from video_stats where video_id='0TdeEhG05q0'
