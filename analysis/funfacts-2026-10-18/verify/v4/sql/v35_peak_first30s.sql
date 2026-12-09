-- F144: long-form videos whose replay peak (score 1, first) starts in the first 30 s; marker 0 share; per channel
create temp table pk as select h.video_id, v.channel_id, v.was_livestream wl, arg_min(h.idx, h.idx) filter (where h.score=1) pidx, min(h.start_ms) filter (where h.score=1) pstart
 from heatmap_markers h join videos v on v.id=h.video_id where not v.is_short group by all;
select 'all' s, count(*) n, sum((pstart<30000)::INT) first30, round(avg((pstart<30000)::INT),3) shr, sum((pstart<30000 and pidx=0)::INT) m0 from pk
union all select 'no livestream flag', count(*), sum((pstart<30000)::INT), round(avg((pstart<30000)::INT),3), sum((pstart<30000 and pidx=0)::INT) from pk where not wl;
select c.title, count(*) n, sum((pstart<30000)::INT) f30, round(avg((pstart<30000)::INT),3) shr, sum((pstart<30000 and pidx=0)::INT) m0 from pk join channels c on c.id=pk.channel_id
 where c.title in ('Spiel und Zeug','simon42','WeLoveTech','c''t 3003') group by 1 union all
 select 'simon42 no-wl', count(*), sum((pstart<30000)::INT), round(avg((pstart<30000)::INT),3), sum((pstart<30000 and pidx=0)::INT) from pk join channels c on c.id=pk.channel_id where c.title='simon42' and not wl;
