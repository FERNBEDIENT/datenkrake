-- How young the corpus is: median publish date, uploads 2026 vs 2008-2020, hours with known duration.
select median(published_at) median_published, count(*) videos from videos;
select sum((published_at >= '2026-01-01')::int) uploads_2026, sum((published_at < '2021-01-01')::int) uploads_2008_2020,
       round(sum(case when published_at >= '2026-01-01' then duration_s end)/3600.0) hrs_2026,
       round(sum(case when published_at < '2020-01-01' then duration_s end)/3600.0) hrs_2008_2019,
       sum((published_at >= '2026-01-01' and is_short)::int) shorts_2026 from videos;
select quantile_cont(date_diff('day', fp, timestamp '2026-10-18 22:08')/365.25, 0.5) median_channel_age_years, median(fp) median_first_upload
from (select min(published_at) fp from videos group by channel_id)
;
-- total hours with known duration, videos with duration, transcripts before 2016
select round(sum(duration_s)/3600.0) total_hrs, count(duration_s) n_dur, (select count(*) from videos where published_at<'2016-01-01') videos_pre2016, (select count(*) from transcripts t join videos v on v.id=t.video_id where not t.no_transcript and v.published_at<'2016-01-01') transcripts_pre2016 from videos
