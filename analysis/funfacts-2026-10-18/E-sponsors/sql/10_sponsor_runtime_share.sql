-- Share of runtime covered by SponsorBlock sponsor segments, among videos checked (video_ad_segments)
with chk as (select a.video_id, a.duration_ms, v.channel_id from video_ad_segments a join videos v on v.id=a.video_id),
sb as (select video_id, sum(end_ms-start_ms) ms from ad_segments where source='sponsorblock' and category='sponsor' group by 1)
select coalesce(c.title,'ALL') ch, count(*) checked, count(sb.video_id) with_sponsor_read,
 round(100.0*sum(coalesce(sb.ms,0))/sum(chk.duration_ms),2) pct_runtime_all_checked,
 round(100.0*sum(sb.ms)/sum(case when sb.video_id is not null then chk.duration_ms end),2) pct_runtime_sponsored_only,
 round(median(sb.ms/1000.0),1) median_sponsor_s_per_video
from chk join channels c on c.id=chk.channel_id left join sb using(video_id)
group by rollup(c.title) having count(sb.video_id)>=5 or c.title is null order by with_sponsor_read desc;
select count(*) n_segments, round(median((end_ms-start_ms)/1000.0),1) median_s, round(sum(end_ms-start_ms)/3600000.0,2) total_hours
from ad_segments where source='sponsorblock' and category='sponsor';
-- highest share of one video's runtime
with sb as (select video_id, sum(end_ms-start_ms) ms, max(duration_ms) dur from ad_segments where source='sponsorblock' and category='sponsor' group by 1)
select sb.video_id, c.title ch, v.title, round(ms/1000.0,1) sponsor_s, dur/1000 dur_s, round(100.0*ms/dur,1) pct from sb join videos v on v.id=sb.video_id join channels c on c.id=v.channel_id order by pct desc limit 3;
