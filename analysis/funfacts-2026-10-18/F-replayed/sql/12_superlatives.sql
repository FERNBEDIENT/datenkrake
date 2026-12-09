-- Flattest and spikiest replay curves. Metric: Gini coefficient of the 100 marker scores
-- (0 = every moment equally replayed, 1 = one spike). Also share of markers above 0.5.
with r as (
  select video_id, score, row_number() over (partition by video_id order by score) i from heatmap_markers),
g as (
  select video_id, sum((2 * i - 101) * score) / (100 * sum(score)) gini,
         avg((score > 0.5)::int) share_above_half, median(score) med
  from r group by 1),
x as (select g.*, c.title channel, v.title, v.is_short, v.was_livestream, v.duration_s
      from g join videos v on v.id = g.video_id join channels c on c.id = v.channel_id)
(select 'spikiest (max gini)' what, * from x order by gini desc limit 3)
union all (select 'flattest (min gini)', * from x order by gini limit 3)
union all (select 'most markers above 0.5', * from x order by share_above_half desc, gini limit 3)
union all (select 'most markers above 0.5, long-form upload', * from x where not is_short and not was_livestream order by share_above_half desc, gini limit 1)
union all (select 'flattest long-form 10+ min (min gini)', * from x where not is_short and not was_livestream and duration_s >= 600 order by gini limit 1);

-- Latest replay peak in absolute time, and the longest video with a heatmap
with pk as (select video_id, idx, start_ms, duration_ms from heatmap_markers where score = 1
            qualify row_number() over (partition by video_id order by idx) = 1)
(select 'latest peak (seconds into video)' what, pk.video_id, c.title channel, v.title, pk.start_ms / 1000 peak_s, pk.duration_ms / 1000 dur_s
 from pk join videos v on v.id = pk.video_id join channels c on c.id = v.channel_id order by start_ms desc limit 1)
union all
(select 'longest video with heatmap', pk.video_id, c.title, v.title, pk.start_ms / 1000, pk.duration_ms / 1000
 from pk join videos v on v.id = pk.video_id join channels c on c.id = v.channel_id order by pk.duration_ms desc limit 1)
union all
(select 'shortest long-form video with heatmap', pk.video_id, c.title, v.title, pk.start_ms / 1000, pk.duration_ms / 1000
 from pk join videos v on v.id = pk.video_id join channels c on c.id = v.channel_id where not v.is_short order by pk.duration_ms limit 1);

-- What is said in the last marker of the spikiest curve (5r5hggPLRr0, peak at idx 99)
select t.start_s, t.text from transcript_segments t
join heatmap_markers h on h.video_id = t.video_id and h.score = 1
where t.video_id = '5r5hggPLRr0' and t.start_s >= h.start_ms / 1000.0 - 20 order by t.start_s;
;
-- heatmap videos per channel (all kinds)
select c.title channel, count(distinct h.video_id) videos from heatmap_markers h join videos v on v.id = h.video_id
join channels c on c.id = v.channel_id group by 1 order by 2 desc limit 3
