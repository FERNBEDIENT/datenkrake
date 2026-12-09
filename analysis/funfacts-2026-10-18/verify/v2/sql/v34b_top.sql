with s as (select video_id, observed_at, views from video_stats where views > 0 and video_id in ('JCwvWkD5Yq0','4zWrb53-h9w'))
select video_id, observed_at::date d, max(views), min(views), count(*) from s where observed_at between '2026-09-10' and '2026-10-16' group by 1,2 order by 1,2;
