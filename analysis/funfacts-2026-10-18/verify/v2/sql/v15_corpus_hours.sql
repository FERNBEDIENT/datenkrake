select count(duration_s) n_dur, count(*) - count(duration_s) n_null, sum(duration_s)/3600.0 h_all, sum(case when not is_short then duration_s end)/3600.0 h_lf, sum(case when is_short then duration_s end)/3600.0 h_short_with_dur, sum(case when was_livestream then duration_s end)/3600.0 h_live from videos;
select count(*) filter (where duration_s is null and not is_short) null_lf from videos;
select min(observed_at), max(observed_at), epoch(max(observed_at)-min(observed_at))/3600 h from channel_stats;
select min(observed_at) from video_stats;
-- what share of hours is livestream archive / >3h
select sum(duration_s)/3600.0 from videos where duration_s>3*3600;
select sum(case when published_at>='2026-05-25 20:06' then duration_s end)/3600 from videos;
