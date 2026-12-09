-- F143: share of long-form heatmap videos whose peak marker is in the last 10 %
create temp table pk as select h.video_id, arg_max(h.idx, h.score) pidx, arg_max(h.start_ms, h.score) ps, max(h.duration_ms) dur from heatmap_markers h group by 1;
create temp table t as select c.title ch, (pk.ps >= 0.9*pk.dur)::int last10, (pk.pidx>=90)::int last10b from pk join videos v on v.id=pk.video_id join channels c on c.id=v.channel_id where not v.is_short;
select count(*), sum(last10), sum(last10b) from t;
select ch, count(*) n, sum(last10) k from t group by 1 having count(*)>=10 order by k/count(*) desc, n desc;
