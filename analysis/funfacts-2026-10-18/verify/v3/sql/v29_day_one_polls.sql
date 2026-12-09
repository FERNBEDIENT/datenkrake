-- M123: polls in first 24 h, long vs Shorts, videos discovered within 1 h
create temp table vv as select id, is_short, published_at from videos where published_at >= '2026-08-16' and published_at < '2026-10-16' and first_seen_at <= published_at + interval 1 hour;
create temp table s as select s.video_id, vv.is_short, s.observed_at, lag(s.observed_at) over (partition by s.video_id order by s.observed_at) prev
 from video_stats s join vv on vv.id=s.video_id where s.observed_at < vv.published_at + interval 24 hour;
select is_short, count(distinct video_id) n, median(np) med_polls from (select video_id, is_short, count(*) np from s group by 1,2) group by 1;
select is_short, round(median(epoch(observed_at-prev))/60,1) med_gap_min from s where prev is not null group by 1;
-- per-video median gap, then median
select is_short, round(median(g)/60,1) from (select video_id, is_short, median(epoch(observed_at-prev)) g from s where prev is not null group by 1,2) group by 1;
