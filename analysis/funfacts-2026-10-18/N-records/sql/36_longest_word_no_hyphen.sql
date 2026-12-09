-- Longest spoken word without hyphens (analysis_video.longestWords, all 12 entries per video),
-- with transcripts.is_generated (auto captions glue words; manual captions use hyphen chains)
with w as (
  select a.video_id, x.len, x.word
  from analysis_video a,
       unnest(from_json(a.data->'$.longestWords', '[{"len":"INTEGER","word":"VARCHAR"}]')) as u(x))
select w.video_id, c.title channel, v.title, w.word, w.len, t.is_generated
from w join videos v on v.id=w.video_id join channels c on c.id=v.channel_id
left join transcripts t on t.video_id=w.video_id
where w.word not like '%-%'
order by w.len desc limit 12;
