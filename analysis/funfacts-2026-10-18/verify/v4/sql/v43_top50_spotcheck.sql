-- F176 spot check: WeLoveTech peak marker text (marker 1) and what precedes it; how often WeLoveTech peaks at idx 1 overall
select h.video_id, h.idx, round(h.start_ms/1000,1) s, string_agg(t.text, ' ' order by t.start_s) txt
from heatmap_markers h join transcript_segments t on t.video_id=h.video_id and t.start_s < (h.start_ms+h.marker_duration_ms)/1000.0 + 2 and t.start_s + t.duration_s > h.start_ms/1000.0 - 6
where h.score=1 and h.video_id in ('Qqu8n1h0aR0','Rf9cI9KHKfg','93YADOQNqfA','Q_QlX8U86cI','8ByH-Fk5mkM','kiVGmbSTUSc') group by all;
with pk as (select h.video_id, arg_max(h.idx, h.score) pidx from heatmap_markers h join videos v on v.id=h.video_id join channels c on c.id=v.channel_id where c.title='WeLoveTech' and not v.is_short group by 1)
select pidx, count(*) from pk group by 1 order by 2 desc limit 5;
