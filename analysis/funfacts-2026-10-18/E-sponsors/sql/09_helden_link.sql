-- The sponsor link in the most current descriptions: Helden E-Bike-Versicherung on Tipps, Tests & News
with d as (select video_id, arg_max(description, last_seen_at) descr from video_descriptions group by 1)
select c.title ch, count(*) descriptions_with_link, min(v.published_at) first_video, max(v.published_at) last_video,
 (select count(*) from d d2 join videos v2 on v2.id=d2.video_id where v2.channel_id=c.id) channel_descriptions
from d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id
where lower(d.descr) like '%bit.ly/helden-bike%' group by c.title, c.id;
-- LLM subset cross-check: videos whose description.sponsors names Helden
select c.title, count(*) llm_videos, count(*) filter (where lower((a.data->'$.description.sponsors')::varchar) like '%helden%') helden
from analysis_llm_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id group by 1 having helden>0;
