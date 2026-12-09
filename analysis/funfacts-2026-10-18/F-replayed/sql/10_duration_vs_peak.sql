-- Do longer videos have later peaks? Long-form only, five duration quintiles.
with pk as (select video_id, idx, start_ms from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1),
d as (select pk.*, v.duration_s, ntile(5) over (order by v.duration_s) q
      from pk join videos v on v.id = pk.video_id where not v.is_short and not v.was_livestream)
select q, count(*) videos, min(duration_s) min_dur_s, max(duration_s) max_dur_s,
       median((idx + 0.5) / 100) median_rel_pos, median(start_ms) / 1000 median_peak_s,
       round(avg((idx = 0)::int), 3) share_peak_marker0
from d group by q order by q;

with pk as (select video_id, idx from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1)
select round(corr(rank_dur, rank_pos), 3) spearman_rho, count(*) n from (
  select rank() over (order by v.duration_s) rank_dur, rank() over (order by pk.idx) rank_pos
  from pk join videos v on v.id = pk.video_id where not v.is_short and not v.was_livestream);
