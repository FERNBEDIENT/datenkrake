-- Total duration of all videos with a duration (long-form; Shorts mostly NULL) vs. observation time
-- from the first channel_stats row to the export moment 2026-10-18 22:08:04 UTC.
with o as (select epoch(timestamp '2026-10-18 22:08:04.707739' - min(observed_at)) as obs_s from channel_stats)
select sum(v.duration_s)                    as video_s,
       round(sum(v.duration_s)/3600.0, 1)   as video_h,
       round(any_value(o.obs_s)/3600.0, 1)  as observation_h,
       round(sum(v.duration_s)/any_value(o.obs_s), 3) as video_s_per_observed_s,
       count(v.duration_s)                  as videos_with_duration,
       count(*) filter (where v.duration_s is null) as videos_without_duration
from videos v, o;
-- new video published inside the window
select round(sum(duration_s)/3600.0,1) as new_video_h, count(*) as new_videos,
       round(sum(duration_s)/3600.0 / 146.08, 2) as new_video_h_per_day
from videos where published_at >= (select min(observed_at) from channel_stats);
