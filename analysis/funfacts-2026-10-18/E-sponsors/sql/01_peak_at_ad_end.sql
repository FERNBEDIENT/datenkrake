-- Videos whose single most-replayed heatmap marker is the marker containing the end of a
-- SponsorBlock segment, or one of its two neighbours. Only segments covering >= 2 full markers.
-- Chance level: 3 of 100 markers = 3 %.
with sp as (select video_id, idx sid, category, start_ms, end_ms from ad_segments where source='sponsorblock'),
endmk as (select sp.video_id, sp.sid, sp.category, h.idx eidx from sp join heatmap_markers h on h.video_id=sp.video_id and sp.end_ms >= h.start_ms and sp.end_ms < h.start_ms + h.marker_duration_ms),
nin as (select sp.video_id, sp.sid, count(*) n_in from sp join heatmap_markers h on h.video_id=sp.video_id and h.start_ms >= sp.start_ms and h.start_ms + h.marker_duration_ms <= sp.end_ms group by all),
pk as (select video_id, arg_max(idx, score) pi from heatmap_markers group by 1),
x as (select e.*, c.title ch, (pk.pi between e.eidx-1 and e.eidx+1) peak_at_end from endmk e join nin using(video_id, sid) join pk using(video_id) join videos v on v.id=e.video_id join channels c on c.id=v.channel_id where n_in>=2)
select category, coalesce(ch,'all channels') ch, count(distinct video_id) n_videos,
 count(distinct video_id) filter (where peak_at_end) videos_peak_at_ad_end,
 round(100.0*count(distinct video_id) filter (where peak_at_end)/count(distinct video_id),1) pct
from x group by grouping sets ((category), (category, ch)) order by category, n_videos desc;
