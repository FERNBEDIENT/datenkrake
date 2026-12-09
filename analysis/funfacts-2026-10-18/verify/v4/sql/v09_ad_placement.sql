-- E036: where sponsor segments start, by channel
select source, category, count(*), count(distinct video_id) from ad_segments group by all order by 3 desc;
with a as (select c.title ch, a.*, a.start_ms/a.duration_ms rel from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
  where a.source='sponsorblock' and a.category='sponsor')
select ch, count(*) n, count(distinct video_id) nv, round(avg((rel<0.1)::INT),3) first10, round(median(start_ms)/1000,0) med_s,
  round(quantile_cont(start_ms,0.25)/1000) q1, round(quantile_cont(start_ms,0.75)/1000) q3, round(median(rel),2) med_rel, round(avg((rel>=0.9)::INT),3) last10
from a group by rollup(ch) order by n desc;
-- per video (first sponsor segment only) to avoid multi-segment videos weighting
with a as (select c.title ch, a.video_id, min(a.start_ms) s, any_value(a.duration_ms) d from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
  where a.source='sponsorblock' and a.category='sponsor' group by 1,2)
select ch, count(*), round(avg((s/d<0.1)::INT),3), round(median(s)/1000) from a group by 1 having count(*)>=10 order by 2 desc;
-- c't 3003 over time (year) first-10% share
with a as (select year(v.published_at) y, a.start_ms/a.duration_ms rel, a.start_ms from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
  where a.source='sponsorblock' and a.category='sponsor' and c.title='c''t 3003') select y, count(*), round(avg((rel<0.1)::INT),2), median(start_ms)/1000 from a group by 1 order by 1;
;
-- second angle: transcript-detected sponsor points for the same channels
with a as (select c.title ch, a.start_ms, a.start_ms/a.duration_ms rel from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id where a.source='transcript')
select ch, count(*), round(avg((rel<0.1)::INT),2) first10, median(start_ms)/1000 med_s, round(median(rel),2) from a where ch in ('c''t 3003','Spiel und Zeug') group by 1;
