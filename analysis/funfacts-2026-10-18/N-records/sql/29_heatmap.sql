-- Heatmap records (heatmap_markers, 100 markers per video, score 1 = most replayed):
-- the score-1 peak that sits furthest into its video (share of duration, then absolute),
-- and the video with the highest median marker score.
with p as (
  select video_id, duration_ms, start_ms, idx from heatmap_markers where score = 1
  qualify row_number() over (partition by video_id order by start_ms) = 1)
(select 'peak furthest (share)' kind, p.video_id, c.title channel, v.title,
   round(100.0*p.start_ms/p.duration_ms,1) val, round(p.start_ms/60000.0,1) as minute_at, round(p.duration_ms/60000.0,1) video_min
 from p join videos v on v.id=p.video_id join channels c on c.id=v.channel_id
 order by p.start_ms::double/p.duration_ms desc, p.duration_ms desc limit 6)
union all
(select 'peak furthest (minutes)', p.video_id, c.title, v.title,
   round(100.0*p.start_ms/p.duration_ms,1), round(p.start_ms/60000.0,1), round(p.duration_ms/60000.0,1)
 from p join videos v on v.id=p.video_id join channels c on c.id=v.channel_id order by p.start_ms desc limit 4)
union all
(select 'highest median score', h.video_id, c.title, v.title, round(median(h.score),3), null, round(max(h.duration_ms)/60000.0,1)
 from heatmap_markers h join videos v on v.id=h.video_id join channels c on c.id=v.channel_id
 group by all order by 5 desc limit 4)
union all
(select 'highest median score, video >= 10 min', h.video_id, c.title, v.title, round(median(h.score),3), null, round(max(h.duration_ms)/60000.0,1)
 from heatmap_markers h join videos v on v.id=h.video_id join channels c on c.id=v.channel_id
 where h.duration_ms >= 600000 group by all order by 5 desc limit 3)
union all
(select 'videos whose peak is the last marker', null, null, null, count(*) filter (where idx = 99), null, count(*) from p);
