-- WeLoveTech closes its long-form videos with "Alexa, Kamera aus".
-- closer = last ~30 words of the transcript (analysis_video.data.closer).
select c.title as channel,
       count(*) as long_videos_with_transcript,
       count(*) filter (where (a.data->>'$.closer') ilike '%kamera aus%') as closer_kamera_aus,
       count(*) filter (where (a.data->>'$.closer') ilike '%alexa%kamera aus%') as closer_alexa_kamera_aus,
       round(100.0 * count(*) filter (where (a.data->>'$.closer') ilike '%alexa%kamera aus%') / count(*), 1) as pct,
       min(v.published_at) filter (where (a.data->>'$.closer') ilike '%alexa%kamera aus%') as first_seen,
       max(v.published_at) filter (where (a.data->>'$.closer') ilike '%alexa%kamera aus%') as last_seen
from analysis_video a
join videos v on v.id = a.video_id
join channels c on c.id = v.channel_id
where not v.is_short
group by 1
having count(*) filter (where (a.data->>'$.closer') ilike '%kamera aus%') > 0
order by closer_kamera_aus desc;

-- per year for WeLoveTech
select year(v.published_at) as yr, count(*) as n,
       count(*) filter (where (a.data->>'$.closer') ilike '%alexa%kamera aus%') as alexa_kamera_aus
from analysis_video a join videos v on v.id = a.video_id join channels c on c.id = v.channel_id
where c.title = 'WeLoveTech' and not v.is_short
group by 1 order by 1;

-- raw segments that contain the phrase anywhere, corpus-wide
select count(*) as segments_with_kamera_aus, count(distinct s.video_id) as videos
from transcript_segments s where lower(s.text) like '%kamera aus%';
