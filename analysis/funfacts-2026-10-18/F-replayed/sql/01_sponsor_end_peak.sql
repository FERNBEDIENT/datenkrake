-- How often the most replayed marker (score 1) contains the END of a SponsorBlock segment,
-- per SponsorBlock category, vs. the number expected if the peak sat at a random marker.
-- Peak = first marker with score 1 (one video has two). Marker "contains the end" when
-- start_ms < end_ms <= start_ms + marker_duration_ms.
with pk as (
  select video_id, start_ms ps, start_ms + marker_duration_ms pe, duration_ms
  from heatmap_markers where score = 1
  qualify row_number() over (partition by video_id order by idx) = 1),
sb as (select video_id, category, start_ms ss, end_ms se from ad_segments where source = 'sponsorblock'),
v as (
  select category, pk.video_id,
         max((ps < se and pe >= se)::int) peak_at_segment_end,
         max((ps < se and pe > ss)::int)  peak_overlaps_segment,
         -- chance that a random marker contains one of this video's segment ends
         sum(pe - ps) / max(duration_ms) expected_at_end
  from pk join sb using (video_id) group by 1, 2)
select category, count(*) videos, sum(peak_at_segment_end) peak_at_end,
       round(avg(peak_at_segment_end), 3) share_at_end,
       sum(peak_overlaps_segment) peak_overlaps, round(sum(expected_at_end), 1) expected_at_end_by_chance
from v group by 1 order by 1;

-- per channel, sponsor category only
with pk as (
  select video_id, start_ms ps, start_ms + marker_duration_ms pe from heatmap_markers where score = 1
  qualify row_number() over (partition by video_id order by idx) = 1),
sb as (select video_id, start_ms ss, end_ms se from ad_segments where source = 'sponsorblock' and category = 'sponsor'),
v as (select pk.video_id, max((ps < se and pe >= se)::int) at_end from pk join sb using (video_id) group by 1)
select c.title channel, count(*) videos, sum(at_end) peak_at_sponsor_end, round(avg(at_end), 3) share_hit
from v join videos vv on vv.id = v.video_id join channels c on c.id = vv.channel_id
group by 1 order by videos desc;

-- how far the sponsor read ends from the middle of the peak marker (seconds), for the hits
with pk as (
  select video_id, start_ms ps, start_ms + marker_duration_ms pe, marker_duration_ms md from heatmap_markers where score = 1
  qualify row_number() over (partition by video_id order by idx) = 1),
sb as (select video_id, start_ms ss, end_ms se from ad_segments where source = 'sponsorblock' and category = 'sponsor')
select count(*) hits, median(md) / 1000 median_marker_s, median(se - ss) / 1000 median_sponsor_len_s,
       median(ss) / 1000 median_sponsor_start_s
from pk join sb using (video_id) where ps < se and pe >= se;

-- where the peak marker sits relative to the (nearest) sponsor read, one row per video
with pk as (select video_id, start_ms ps, start_ms + marker_duration_ms pe from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1),
sb as (select video_id, start_ms ss, end_ms se from ad_segments where source = 'sponsorblock' and category = 'sponsor'),
j as (select pk.video_id, case when pe <= ss then 'before' when ps >= se then 'after' when ps <= ss and pe >= se then 'covers'
        when ps < ss then 'contains_start' when pe > se then 'contains_end' else 'fully_inside' end rel,
        least(abs((ps + pe) / 2 - ss), abs((ps + pe) / 2 - se)) dist from pk join sb using (video_id)),
b as (select * from j qualify row_number() over (partition by video_id order by dist) = 1)
select rel, count(*) videos from b group by 1 order by 2 desc
