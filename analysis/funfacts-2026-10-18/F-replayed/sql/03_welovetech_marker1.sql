-- Long-form videos where marker 1 (about 6-16 s in) scores higher than marker 0 (the first seconds).
-- In most channels marker 0 is high (people start at the start), WeLoveTech is the exception.
select coalesce(c.title, 'ALL') channel, count(*) videos,
       round(avg(m0.score), 3) mean_marker0, round(avg(m1.score), 3) mean_marker1,
       round(avg((m1.score > m0.score)::int), 3) share_marker1_beats_marker0,
       median(m1.start_ms) / 1000 median_marker1_start_s
from heatmap_markers m0
join heatmap_markers m1 on m1.video_id = m0.video_id and m1.idx = 1
join videos v on v.id = m0.video_id join channels c on c.id = v.channel_id
where m0.idx = 0 and not v.is_short and not v.was_livestream
group by rollup (c.title) having count(*) >= 10
order by share_marker1_beats_marker0 desc;

-- What WeLoveTech says in marker 1 for its 131 long-form videos: share of markers 0/1 that
-- start with the greeting, and share of peak markers at idx 1
select count(*) wlt_videos,
       sum((pk.idx = 1)::int) peak_is_marker1,
       sum((pk.idx = 0)::int) peak_is_marker0
from (select h.video_id, h.idx from heatmap_markers h where score = 1
      qualify row_number() over (partition by video_id order by idx) = 1) pk
join videos v on v.id = pk.video_id join channels c on c.id = v.channel_id
where c.title = 'WeLoveTech' and not v.is_short and not v.was_livestream;

select round(avg((lower(t.text) like '%herzlich willkommen%')::int), 3) share_first_segment_greeting, count(*) n
from transcript_segments t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where c.title = 'WeLoveTech' and t.idx = 0 and not v.is_short and not v.was_livestream
  and t.video_id in (select video_id from heatmap_markers);
