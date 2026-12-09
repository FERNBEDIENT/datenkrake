-- Alex Kly, kiu5DGCIEBw: views and likes on 2026-08-24 (last value that day) and at the last poll.
-- The video is in the cool tier; last poll 2026-09-24, so the end value is not current.
select 'on 2026-08-24' as point, max(views) as n_views, max(likes) as n_likes from video_stats
 where video_id = 'kiu5DGCIEBw' and observed_at::date = date '2026-08-24'
union all
select 'last poll ' || max(observed_at)::varchar, arg_max(views, observed_at), arg_max(likes, observed_at) from video_stats
 where video_id = 'kiu5DGCIEBw' and views > 0
union all
select 'published ' || published_at::varchar || ', last_polled_at ' || last_polled_at::varchar, null, null from videos where id = 'kiu5DGCIEBw';
