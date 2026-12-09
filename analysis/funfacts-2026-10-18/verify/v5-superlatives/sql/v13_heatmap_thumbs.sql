select count(distinct video_id) n_heatmaps from heatmap_markers
;
-- peak (score=1) position; ties: take the latest peak marker
with p as (select video_id, duration_ms, max(idx) idx, max(start_ms) st from heatmap_markers where score = 1 group by 1,2)
select count(*) filter (where idx=99) n_last_marker, count(*) n from p
;
with p as (select video_id, duration_ms, max(idx) idx, max(start_ms) st from heatmap_markers where score = 1 group by 1,2)
select p.video_id, c.title ch, idx, st/60000.0 st_min, duration_ms/60000.0 dur_min from p join videos v on v.id=p.video_id join channels c on c.id=v.channel_id where idx=99 order by duration_ms desc limit 3
;
with p as (select video_id, duration_ms, max(idx) idx, max(start_ms) st from heatmap_markers where score = 1 group by 1,2)
select p.video_id, c.title ch, idx, st/60000.0 st_min, duration_ms/60000.0 dur_min from p join videos v on v.id=p.video_id join channels c on c.id=v.channel_id order by st desc limit 3
;
-- median heatmap score
select h.video_id, c.title ch, median(score) med, any_value(duration_ms)/1000 dur_s from heatmap_markers h join videos v on v.id=h.video_id join channels c on c.id=v.channel_id group by all order by med desc limit 3
;
select h.video_id, c.title ch, v.title, median(score) med, any_value(duration_ms)/1000 dur_s from heatmap_markers h join videos v on v.id=h.video_id join channels c on c.id=v.channel_id where h.duration_ms >= 600000 group by all order by med desc limit 3
;
-- thumbnails
select t.video_id, c.title ch, bytes, width, height from thumbnails t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id order by bytes desc limit 3
;
select f.video_id, c.title ch, (data->>'$.faces')::int faces from thumbnail_features f join videos v on v.id=f.video_id join channels c on c.id=v.channel_id order by faces desc nulls last limit 4
;
select f.video_id, c.title ch, (data->>'$.textWords')::int w from thumbnail_features f join videos v on v.id=f.video_id join channels c on c.id=v.channel_id order by w desc nulls last limit 7
;
select count(*) from thumbnail_features
