-- E141 SponsorBlock sponsor segments: seconds per video and share of runtime
create temp table sp as select a.video_id, a.duration_ms, a.start_ms, a.end_ms from ad_segments a where a.source='sponsorblock' and a.category='sponsor' and a.end_ms is not null;
select count(*) segs, count(distinct video_id) vids, median((end_ms-start_ms)/1000.0) med_seg_s, sum(end_ms-start_ms)/3.6e6 hours from sp;
with v as (select video_id, sum(end_ms-start_ms)/1000.0 s, max(duration_ms)/1000.0 dur from sp group by 1)
select count(*), median(s) med_s, round(sum(s)/sum(dur)*100,2) pooled_pct, round(median(s/dur)*100,2) med_pct from v;
with v as (select sp.video_id, c.title ch, sum(end_ms-start_ms)/1000.0 s, max(sp.duration_ms)/1000.0 dur from sp join videos x on x.id=sp.video_id join channels c on c.id=x.channel_id group by 1,2)
select ch, count(*) n, round(sum(s)/sum(dur)*100,2) pooled, round(median(s/dur)*100,2) med_pct from v group by 1 order by n desc limit 5;
-- checked videos: all video_ad_segments rows (with or without segments) -> share of runtime
select count(*) checked, round((select sum(end_ms-start_ms) from sp)*100.0/sum(duration_ms),2) pct_all from video_ad_segments
