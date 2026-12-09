select v.published_at, v.poll_tier, v.is_short, v.was_livestream, v.duration_s from videos v where id='IyzcgOAgRbY'
;
select observed_at, views, likes from video_stats where video_id='IyzcgOAgRbY' and observed_at between '2026-09-06 14:00' and '2026-09-07 01:00' order by observed_at
