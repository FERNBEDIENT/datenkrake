-- Shorts: share of uploads vs share of hours. Shorts mostly have no duration_s, so bound
-- their hours: at most 60 s before 2024-10-15 (when YouTube allowed 3-minute Shorts), at most 180 s after.
with b as (select
    count(*) filter (where is_short) shorts, count(*) all_videos,
    sum(duration_s) filter (where not is_short) lf_s,
    count(*) filter (where is_short and published_at < '2024-10-15')*60
      + count(*) filter (where is_short and published_at >= '2024-10-15')*180 shorts_ub_s
  from videos)
select shorts, all_videos, round(100.0*shorts/all_videos, 1) pct_uploads_short,
       round(lf_s/3600.0) longform_hours, round(shorts_ub_s/3600.0) shorts_hours_upper,
       round(100.0*shorts_ub_s/(shorts_ub_s + lf_s), 1) pct_hours_upper,
       round(shorts*34/3600.0) shorts_hours_at_34s,
       round(100.0*shorts*34/(shorts*34 + lf_s), 1) pct_hours_at_34s
from b;
-- median of the 371 Shorts that do have a duration
select count(*) n, median(duration_s) med from videos where is_short and duration_s is not null;
-- per channel share of Shorts (>= 100 videos)
select c.title, count(*) n, round(100*avg(is_short::int), 1) pct_short
from videos v join channels c on c.id = v.channel_id group by 1 having n >= 100 order by pct_short desc limit 5;
