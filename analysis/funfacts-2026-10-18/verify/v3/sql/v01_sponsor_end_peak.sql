-- v3: settle "peak at end of sponsor read" (E003, F011, E139)
create temp table pk as
select video_id, idx as pidx, start_ms, marker_duration_ms, duration_ms
from (select *, row_number() over (partition by video_id order by score desc, idx) rn from heatmap_markers) where rn=1;
create temp table nties as select video_id, count(*) filter (where score>=0.999999) n1 from heatmap_markers group by 1;
create temp table sp as
select a.video_id, a.start_ms s, a.end_ms::bigint e, a.duration_ms adur
from ad_segments a where a.source='sponsorblock' and a.category='sponsor' and a.video_id in (select video_id from pk);
-- end marker index per sponsor segment
create temp table spm as
select sp.*, m.idx eidx, m.duration_ms hdur from sp join heatmap_markers m on m.video_id=sp.video_id and sp.e >= m.start_ms and sp.e < m.start_ms+m.marker_duration_ms;
select count(distinct video_id) videos_sp_heat from sp;
select count(distinct video_id) videos_with_end_marker from spm;
create temp table hit as
select pk.video_id, max(case when pk.pidx=spm.eidx then 1 else 0 end) hit0,
       max(case when pk.pidx between spm.eidx and spm.eidx+1 then 1 else 0 end) hit01,
       max(case when abs(pk.pidx-spm.eidx)<=1 then 1 else 0 end) hitpm1,
       count(*) nseg
from pk join spm using(video_id) group by 1;
select count(*) n, sum(hit0) hit_contain, sum(hit01) hit_contain_or_next, sum(hitpm1) hit_pm1, round(sum(hit0)/count(*),3) p0, round(sum(hit01)/count(*),3) p01, round(sum(hitpm1)/count(*),3) ppm1, sum(nseg) segs from hit;
-- by channel
select c.title, count(*) n, sum(hit0) h0, sum(hit01) h01, sum(hitpm1) hpm1 from hit join videos v on v.id=hit.video_id join channels c on c.id=v.channel_id group by 1 order by n desc;
-- duration mismatch between ad_segments and heatmap
select count(*) filter (where abs(adur-hdur)>5000) mism, count(*) from spm;
-- ties at score 1
select count(*) filter (where n1>1) videos_tied, count(*) from nties where video_id in (select video_id from hit);
-- chance: expected hits = sum over videos of (#distinct end markers incl. window)/100
select sum(k0)/1.0 exp_contain, sum(k01) exp_contain_next from (select video_id, count(distinct eidx)/100.0 k0, count(distinct eidx)*2/100.0 k01 from spm group by 1);
-- other categories
select a.category, count(distinct a.video_id) n, count(distinct case when pk.pidx=m.idx then a.video_id end) h0,
 count(distinct case when pk.pidx between m.idx and m.idx+1 then a.video_id end) h01
from ad_segments a join pk using(video_id) join heatmap_markers m on m.video_id=a.video_id and a.end_ms >= m.start_ms and a.end_ms < m.start_ms+m.marker_duration_ms
where a.source='sponsorblock' group by 1 order by 2 desc;
