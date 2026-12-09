-- Where the replay peak sits, as a fraction of runtime (marker centre = (idx + 0.5) / 100).
with pk as (select video_id, idx, start_ms from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1)
select case when v.is_short then 'short' when v.was_livestream then 'live' else 'longform' end kind,
       count(*) videos, median((idx + 0.5) / 100) median_peak_pos, round(avg((idx + 0.5) / 100), 3) mean_peak_pos,
       median(start_ms) / 1000 median_peak_second
from pk join videos v on v.id = pk.video_id group by rollup (1) order by 1;

with pk as (select video_id, idx, start_ms from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1)
select c.title channel, count(*) videos, median((idx + 0.5) / 100) median_peak_pos,
       median(start_ms) / 1000 median_peak_second, median(v.duration_s) median_duration_s
from pk join videos v on v.id = pk.video_id join channels c on c.id = v.channel_id
where not v.is_short and not v.was_livestream group by 1 having count(*) >= 10 order by median_peak_pos;
