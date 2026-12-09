-- Ended livestreams peak later than uploads: median relative peak position, per kind,
-- and within the channels that have both (>= 10 of each).
with pk as (select video_id, idx from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1),
d as (select c.title channel, v.was_livestream live, (idx + 0.5) / 100 pos, (idx = 0)::int m0
      from pk join videos v on v.id = pk.video_id join channels c on c.id = v.channel_id where not v.is_short)
select channel, live, count(*) videos, median(pos) median_peak_pos, round(avg(m0), 3) share_marker0 from d
where channel in (select channel from d group by 1 having sum(live::int) >= 10 and sum((not live)::int) >= 10)
   or channel is null
group by rollup (channel, live) order by channel nulls first, live;

with pk as (select video_id, idx from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1)
select v.was_livestream live, count(*) videos, median((idx + 0.5) / 100) median_peak_pos
from pk join videos v on v.id = pk.video_id where not v.is_short group by 1;
