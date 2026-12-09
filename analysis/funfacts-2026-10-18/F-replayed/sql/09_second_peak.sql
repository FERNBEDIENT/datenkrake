-- Second-highest peak of long-form videos: highest marker at least 6 markers (6 % of runtime) away
-- from the main peak, so the shoulder of the main peak does not count.
with pk as (select video_id, idx pidx from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1),
s2 as (select h.video_id, h.idx sidx, h.score s2, pk.pidx, v.duration_s
       from heatmap_markers h join pk using (video_id) join videos v on v.id = h.video_id
       where not v.is_short and not v.was_livestream and abs(h.idx - pk.pidx) > 5
       qualify row_number() over (partition by h.video_id order by h.score desc, h.idx) = 1)
select count(*) videos, median(abs(sidx - pidx)) median_gap_pct_runtime,
       median(abs(sidx - pidx) * duration_s / 100.0) median_gap_s,
       round(median(s2), 3) median_second_peak_score,
       round(avg((s2 >= 0.9)::int), 3) share_second_peak_ge_0_9,
       round(avg((abs(sidx - pidx) >= 30)::int), 3) share_gap_ge_30pct,
       round(avg((sidx < pidx)::int), 3) share_second_before_first
from s2;

-- per channel (equal footing check)
with pk as (select video_id, idx pidx from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1),
s2 as (select h.video_id, h.idx sidx, h.score s2, pk.pidx
       from heatmap_markers h join pk using (video_id) join videos v on v.id = h.video_id
       where not v.is_short and not v.was_livestream and abs(h.idx - pk.pidx) > 5
       qualify row_number() over (partition by h.video_id order by h.score desc, h.idx) = 1)
select c.title channel, count(*) videos, median(abs(sidx - pidx)) median_gap_pct, round(median(s2), 3) median_s2
from s2 join videos v on v.id = s2.video_id join channels c on c.id = v.channel_id
group by 1 having count(*) >= 20 order by median_gap_pct;
