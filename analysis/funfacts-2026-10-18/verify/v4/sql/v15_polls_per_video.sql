-- M060: polls per touched video per day, by month; warm tier interval
create temp table dd as select cast(observed_at as date) d, count(*) polls, count(distinct video_id) vids from video_stats
 where observed_at >= '2026-06-09' and observed_at < '2026-10-18' and not (observed_at >= '2026-08-07' and observed_at < '2026-08-16') group by 1;
select month(d) m, count(*) n_days, round(avg(polls)) polls_day, round(avg(vids)) vids_day, round(avg(polls/vids),2) per_video, round(sum(polls)/sum(vids),2) pooled from dd group by 1 order by 1;
-- warm tier: polls per day per video in October (current tier)
with w as (select vs.video_id, count(*) n from video_stats vs join videos v on v.id=vs.video_id where v.poll_tier='warm' and vs.observed_at>='2026-10-01' and vs.observed_at<'2026-10-18' group by 1)
select count(*) vids, round(median(n/17.0),2) med_per_day, round(24/median(n/17.0),1) hours_between from w;
select poll_tier, count(*) from videos group by 1;
-- median gap between successive polls for warm videos in October
with s as (select vs.video_id, vs.observed_at, lag(vs.observed_at) over (partition by vs.video_id order by vs.observed_at) p from video_stats vs join videos v on v.id=vs.video_id where v.poll_tier='warm' and vs.observed_at>='2026-10-01')
select round(median(epoch(observed_at-p))/3600,2) median_gap_h, round(avg(epoch(observed_at-p))/3600,2) mean_gap_h from s where p is not null;
