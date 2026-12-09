-- Share of videos whose replay peak starts in the first 30 seconds, and how many of those are
-- simply marker 0 (the very start of the video).
with pk as (select video_id, idx, start_ms from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1)
select case when v.is_short then 'short' when v.was_livestream then 'live' else 'longform' end kind,
       count(*) videos, sum((start_ms < 30000)::int) peak_first30s, round(avg((start_ms < 30000)::int), 3) share_first30s,
       sum((idx = 0)::int) peak_marker0, round(sum((idx = 0)::int) / sum((start_ms < 30000)::int), 3) marker0_share_of_first30s
from pk join videos v on v.id = pk.video_id group by rollup (1) order by 1;

with pk as (select video_id, idx, start_ms from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1)
select c.title channel, count(*) videos, round(avg((start_ms < 30000)::int), 3) share_first30s,
       round(avg((idx = 0)::int), 3) share_marker0
from pk join videos v on v.id = pk.video_id join channels c on c.id = v.channel_id
where not v.is_short and not v.was_livestream group by 1 having count(*) >= 10 order by share_first30s desc;
