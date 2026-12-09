-- F012: average replay curve over long-form videos, by marker index
with h as (select h.*, v.channel_id from heatmap_markers h join videos v on v.id=h.video_id where not v.is_short)
select count(distinct video_id) n_videos, round(avg(score),3) mean_all,
  round(avg(case when idx between 45 and 54 then score end),3) mid,
  round(avg(case when idx >= 95 then score end),3) last5,
  round(avg(case when idx >= 95 then score end)/avg(score),2) ratio,
  round(avg(case when idx < 5 then score end),3) first5
from h;
-- peak position: idx of max score per video (first if tie)
with h as (select h.* from heatmap_markers h join videos v on v.id=h.video_id where not v.is_short),
pk as (select video_id, arg_max(idx, score) pidx, count(*) nm, sum((score=1)::INT) n_one from h group by 1)
select count(*) n, sum((pidx>=90)::INT) last10, round(avg((pidx>=90)::INT),3) shr, sum((n_one>1)::INT) n_ties, min(nm), max(nm) from pk;
-- channel-equal weighting
with h as (select h.*, v.channel_id from heatmap_markers h join videos v on v.id=h.video_id where not v.is_short),
c as (select channel_id, avg(case when idx between 45 and 54 then score end) mid, avg(case when idx>=95 then score end) l5, avg(score) m, count(distinct video_id) n from h group by 1)
select count(*) channels, round(avg(mid),3), round(avg(l5),3), round(avg(m),3), sum((l5<m)::INT) ch_last5_below_mean from c;
-- excluding the last marker (end screen) does the last5 still look low? per idx 90..99
with h as (select h.* from heatmap_markers h join videos v on v.id=h.video_id where not v.is_short)
select idx, round(avg(score),3) from h where idx>=88 or idx<3 group by 1 order by 1;
;
-- peak in last 10 % excluding real long livestreams (>1h) but keeping premieres
with pk as (select h.video_id, arg_max(h.idx, h.score) pidx from heatmap_markers h join videos v on v.id=h.video_id
  where not v.is_short and not (v.was_livestream and coalesce(v.duration_s,0) > 3600) group by 1)
select count(*), sum((pidx>=90)::INT), round(avg((pidx>=90)::INT),3) from pk;
