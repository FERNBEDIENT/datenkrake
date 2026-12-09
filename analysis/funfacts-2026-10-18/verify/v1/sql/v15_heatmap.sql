-- F085 marker 1 > marker 0, peak at marker 0, per channel, long-form
create temp table hm as select h.*, c.title ch from heatmap_markers h join videos v on v.id=h.video_id join channels c on c.id=v.channel_id where not v.is_short;
select count(distinct video_id) from hm;
with p as (select video_id, ch, max(score) filter (where idx=1) s1, max(score) filter (where idx=0) s0, arg_max(idx, score) pk, max(start_ms) filter (where idx=1) st1 from hm group by 1,2)
select ch, count(*) n, round(avg((s1>s0)::int),3) m1_gt_m0, sum((pk=0)::int) peak0, median(st1)/1000.0 m1_start_s from p group by 1 having count(*)>=10 order by m1_gt_m0 desc limit 5;
with p as (select video_id, max(score) filter (where idx=1) s1, max(score) filter (where idx=0) s0, arg_max(idx, score) pk from hm group by 1)
select count(*), round(avg((s1>s0)::int),3), round(avg((pk=0)::int),3) from p;
-- ties at score 1: how many videos have more than one marker at max
with m as (select video_id, max(score) mx from hm group by 1) select count(*) filter (where k>1) from (select h.video_id, count(*) filter (where score=m.mx) k from hm h join m using(video_id) group by 1);
-- F145 second peak at least 6 markers away from main peak
with pk as (select video_id, arg_max(idx, score) p, max(score) mx, max(duration_ms) dur from hm group by 1),
sec as (select h.video_id, arg_max(h.idx, h.score) p2, max(h.score) s2 from hm h join pk using(video_id) where abs(h.idx-pk.p)>=6 group by 1)
select count(*) n, median(abs(p2-p)) med_gap_markers, median(abs(p2-p)*dur/100.0/1000) med_gap_s, round(avg((s2>=0.9)::int),3) s2_ge_09, round(avg((p2<p)::int),3) before_main from pk join sec using(video_id)
;
-- same restricted to non-streams-tab, to compare with the explorers' n
select count(distinct h.video_id) from heatmap_markers h join videos v on v.id=h.video_id where not v.is_short and not v.was_livestream;
select count(distinct h.video_id) from heatmap_markers h join videos v on v.id=h.video_id where not v.is_short and v.published_at>='2026-05-25'
;
-- F145: gap among the videos whose second peak is >= 0.9 (what the German sentence describes)
with pk as (select video_id, arg_max(idx, score) p, max(duration_ms) dur from hm group by 1),
sec as (select h.video_id, arg_max(h.idx, h.score) p2, max(h.score) s2 from hm h join pk using(video_id) where abs(h.idx-pk.p)>=6 group by 1)
select count(*) n, median(abs(p2-p)) gap_markers, median(abs(p2-p)*dur/100.0/1000) gap_s from pk join sec using(video_id) where s2>=0.9
