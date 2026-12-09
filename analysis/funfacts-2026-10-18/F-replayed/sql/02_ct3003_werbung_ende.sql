-- c't 3003 closes its sponsor reads with the words "Werbung Ende".
-- Among long-form c't 3003 videos with heatmap and transcript: in how many does the
-- peak marker (score 1) contain the caption segment that says "werbung ende"?
-- A segment belongs to a marker when its midpoint falls inside the marker.
with mk as (
  select h.video_id, h.idx, h.score,
         lower(string_agg(t.text, ' ')) txt
  from heatmap_markers h
  join videos v on v.id = h.video_id
  join channels c on c.id = v.channel_id
  left join transcript_segments t on t.video_id = h.video_id
       and t.start_s + t.duration_s / 2 >= h.start_ms / 1000.0
       and t.start_s + t.duration_s / 2 <  (h.start_ms + h.marker_duration_ms) / 1000.0
  where c.title = 'c''t 3003' and not v.is_short and not v.was_livestream
    and h.video_id in (select distinct video_id from transcript_segments)
  group by all),
per_video as (
  select video_id,
         max((txt like '%werbung ende%')::int) says_it,
         max((score = 1 and txt like '%werbung ende%')::int) peak_on_it
  from mk group by 1)
select count(*) ct_videos_with_heatmap_and_transcript, sum(says_it) videos_saying_werbung_ende,
       sum(peak_on_it) peak_on_werbung_ende, round(sum(peak_on_it) / sum(says_it), 3) share_hit
from per_video;

-- same, but the peak may also be the marker right after the phrase (the read ends a few seconds later)
with mk as (
  select h.video_id, h.idx, h.score, lower(string_agg(t.text, ' ')) txt
  from heatmap_markers h
  join videos v on v.id = h.video_id join channels c on c.id = v.channel_id
  left join transcript_segments t on t.video_id = h.video_id
       and t.start_s + t.duration_s / 2 >= h.start_ms / 1000.0
       and t.start_s + t.duration_s / 2 <  (h.start_ms + h.marker_duration_ms) / 1000.0
  where c.title = 'c''t 3003' and not v.is_short and not v.was_livestream
    and h.video_id in (select distinct video_id from transcript_segments)
  group by all),
ph as (select video_id, idx from mk where txt like '%werbung ende%'),
pk as (select video_id, idx from mk where score = 1)
select count(distinct ph.video_id) videos_saying_it,
       count(distinct case when pk.idx between ph.idx and ph.idx + 1 then ph.video_id end) peak_on_or_right_after
from ph left join pk using (video_id);
;
-- corpus-wide lift: long-form videos with heatmap and transcript, share of peak markers vs other
-- markers whose captions contain an "end of ad" phrase
with mk as (
  select h.video_id, h.idx, h.score, coalesce(lower(string_agg(t.text, ' ')), '') txt
  from heatmap_markers h join videos v on v.id = h.video_id
  left join transcript_segments t on t.video_id = h.video_id
       and t.start_s + t.duration_s / 2 >= h.start_ms / 1000.0
       and t.start_s + t.duration_s / 2 <  (h.start_ms + h.marker_duration_ms) / 1000.0
  where not v.is_short and not v.was_livestream
    and h.video_id in (select distinct video_id from transcript_segments)
  group by all),
f as (select score = 1 is_peak, regexp_matches(txt, 'werbung ende|ende der werbung|werbeblock|werbung vorbei|zurück zum video|nach der werbung|und jetzt zurück') hit from mk)
select sum((is_peak and hit)::int) peak_hits, sum(is_peak::int) peaks,
       sum((not is_peak and hit)::int) other_hits, sum((not is_peak)::int) other_markers,
       round((sum((is_peak and hit)::int) / sum(is_peak::int)) / (sum((not is_peak and hit)::int) / sum((not is_peak)::int)), 1) lift
from f
