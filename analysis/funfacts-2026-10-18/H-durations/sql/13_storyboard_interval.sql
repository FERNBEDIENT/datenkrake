-- Storyboard interval is a step function of duration, so frames per minute carry no cut information.
select s.interval_ms, count(*) n, min(v.duration_s) min_dur, max(v.duration_s) max_dur
from video_storyboard s join videos v on v.id = s.video_id group by 1 order by 1;
select count(*) n,
       count(*) filter (where abs(s.total_frames*s.interval_ms/1000.0 - v.duration_s) <= 0.02*v.duration_s) within_2pct
from video_storyboard s join videos v on v.id = s.video_id where s.interval_ms > 0 and v.duration_s > 0;
