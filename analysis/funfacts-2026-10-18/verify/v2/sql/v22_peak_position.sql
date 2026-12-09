create temp table pk as select h.video_id, arg_max(h.idx, h.score) pidx, count(*) filter (where score=1) n1 from heatmap_markers h group by 1;
create temp table p as select v.channel_id, v.was_livestream lv, v.duration_s, (pidx+0.5)/100 pos, pidx from pk join videos v on v.id=pk.video_id where not v.is_short;
select lv, count(*), median(pos), avg((pidx=0)::int) at_start from p group by 1;
select c.title, count(*) n, median(pos) med, avg(pos) mean from p join channels c on c.id=p.channel_id where not lv group by 1 having count(*)>=10 order by med;
-- excluding peaks in first 2 markers (intro skip) 
select c.title, count(*) n, median(pos) med from p join channels c on c.id=p.channel_id where not lv and pidx>=2 group by 1 having count(*)>=10 order by med limit 4;
-- with premieres kept (all lv under 1h counted as uploads)
select c.title, count(*) n, median(pos) med from p join channels c on c.id=p.channel_id where (not lv or duration_s<3600) group by 1 having count(*)>=10 order by med;
