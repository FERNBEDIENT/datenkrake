-- Mean marker score aligned on the marker that contains the end of a SponsorBlock sponsor read
-- (offset 0), from 10 markers before to 10 after. One row per sponsor segment, all heatmap videos.
with sb as (select video_id, start_ms ss, end_ms se from ad_segments where source = 'sponsorblock' and category = 'sponsor'),
k as (select sb.video_id, sb.ss, sb.se, h.idx k from sb join heatmap_markers h on h.video_id = sb.video_id
      and h.start_ms < sb.se and h.start_ms + h.marker_duration_ms >= sb.se),
a as (select h.idx - k.k as rel_marker, h.score from k join heatmap_markers h on h.video_id = k.video_id and h.idx between k.k - 10 and k.k + 10)
select rel_marker, count(*) n, round(avg(score), 3) mean_score, round(median(score), 3) median_score from a group by 1 order by 1
