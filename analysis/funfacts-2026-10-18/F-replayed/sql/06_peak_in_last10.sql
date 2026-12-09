-- Share of videos whose replay peak (score 1) is in the last 10 % (markers 90-99).
-- A uniform peak would land there 10 % of the time.
with pk as (select video_id, idx from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1)
select case when v.is_short then 'short' when v.was_livestream then 'live' else 'longform' end kind,
       count(*) videos, sum((idx >= 90)::int) peak_last10, round(avg((idx >= 90)::int), 3) share_last10,
       sum((idx >= 95)::int) peak_last5
from pk join videos v on v.id = pk.video_id group by rollup (1) order by 1;

-- per channel, long-form, channels with >= 10 videos
with pk as (select video_id, idx from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1),
l5 as (select video_id, avg(score) last5 from heatmap_markers where idx >= 95 group by 1)
select c.title channel, count(*) videos, sum((idx >= 90)::int) peak_last10, round(avg((idx >= 90)::int), 3) share_last10,
       round(avg(last5), 3) mean_score_last5pct
from pk join l5 using (video_id) join videos v on v.id = pk.video_id join channels c on c.id = v.channel_id
where not v.is_short and not v.was_livestream group by 1 having count(*) >= 10 order by share_last10 desc, mean_score_last5pct desc;

-- the long-form videos whose peak is in the last 5 %
with pk as (select video_id, idx from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1)
select pk.video_id, c.title channel, v.title, pk.idx, v.duration_s
from pk join videos v on v.id = pk.video_id join channels c on c.id = v.channel_id
where not v.is_short and not v.was_livestream and idx >= 95 order by idx desc;
