-- Average "most replayed" curve of long-form videos (no Shorts, no livestreams) in 20 bins of 5 % runtime.
-- mean_score: pooled over videos. equal_channel_mean: mean of per-channel means (removes the
-- weight of Spiel und Zeug, c't 3003 and SmarthomeAssistent).
with m as (
  select h.video_id, v.channel_id, h.idx // 5 bin, h.score
  from heatmap_markers h join videos v on v.id = h.video_id
  where not v.is_short and not v.was_livestream),
ch as (select channel_id, bin, avg(score) s from m group by 1, 2)
select m.bin, m.bin * 5 || '-' || (m.bin + 1) * 5 || ' %' runtime, count(distinct m.video_id) videos,
       round(avg(m.score), 3) mean_score, round(median(m.score), 3) median_score,
       round((select avg(s) from ch where ch.bin = m.bin), 3) equal_channel_mean
from m group by m.bin order by m.bin;

-- the last 5 % vs. the whole video
select round(avg(case when h.idx >= 95 then h.score end), 3) mean_last5pct,
       round(avg(h.score), 3) mean_all,
       round(avg(case when h.idx between 45 and 54 then h.score end), 3) mean_middle_45_55pct,
       round(avg(case when h.idx >= 95 then h.score end) / avg(h.score), 2) ratio_last5_to_all
from heatmap_markers h join videos v on v.id = h.video_id
where not v.is_short and not v.was_livestream;
