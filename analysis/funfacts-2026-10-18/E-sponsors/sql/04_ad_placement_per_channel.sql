-- Where the SponsorBlock sponsor segment starts, per channel
select coalesce(c.title,'ALL') ch, count(*) n_segments, count(distinct a.video_id) n_videos,
 round(100*avg(case when a.start_ms < 0.10*a.duration_ms then 1 else 0 end),1) pct_start_in_first_10pct,
 round(100*avg(case when a.start_ms >= 0.10*a.duration_ms and a.start_ms < 0.90*a.duration_ms then 1 else 0 end),1) pct_middle,
 round(100*avg(case when a.start_ms >= 0.90*a.duration_ms then 1 else 0 end),1) pct_last_10pct,
 round(median(a.start_ms/1000.0),0) median_start_s,
 round(quantile_cont(a.start_ms/1000.0, 0.25),0) q25_start_s, round(quantile_cont(a.start_ms/1000.0, 0.75),0) q75_start_s,
 round(median(a.start_ms*100.0/a.duration_ms),1) median_start_pct_of_runtime
from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
where a.source='sponsorblock' and a.category='sponsor'
group by rollup(c.title) order by n_segments desc;
