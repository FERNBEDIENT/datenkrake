-- D032: WeLoveTech videos ending on "Alexa, Kamera aus"
with w as (select v.id, v.published_at, v.is_short, a.data->>'$.closer' closer from videos v join channels c on c.id=v.channel_id
  join analysis_video a on a.video_id=v.id where c.title='WeLoveTech')
select is_short, count(*) n, sum((lower(closer) like '%kamera aus%')::INT) kamera_aus, sum((lower(closer) like '%alexa%kamera aus%')::INT) alexa_kamera_aus,
  min(published_at) filter (where lower(closer) like '%kamera aus%') first_, max(published_at) filter (where lower(closer) like '%kamera aus%') last_ from w group by 1;
-- by year
with w as (select v.id, v.published_at, a.data->>'$.closer' closer from videos v join channels c on c.id=v.channel_id
  join analysis_video a on a.video_id=v.id where c.title='WeLoveTech' and not v.is_short)
select year(published_at) y, count(*), sum((lower(closer) like '%kamera aus%')::INT) from w group by 1 order by 1;
-- last segments of the transcript (independent of closer): phrase in the last 60 s
with w as (select v.id, v.published_at from videos v join channels c on c.id=v.channel_id where c.title='WeLoveTech' and not v.is_short),
s as (select ts.video_id, ts.start_s, ts.text, max(ts.start_s) over (partition by ts.video_id) mx from transcript_segments ts join w on w.id=ts.video_id)
select count(distinct video_id) vids_with_transcript, count(distinct video_id) filter (where start_s >= mx-60 and lower(text) like '%kamera aus%') in_last60s,
  count(distinct video_id) filter (where lower(text) like '%kamera aus%') anywhere from s;
-- latest WeLoveTech upload and its closer
select v.id, v.published_at, v.is_short, a.data->>'$.closer' from videos v join channels c on c.id=v.channel_id left join analysis_video a on a.video_id=v.id where c.title='WeLoveTech' order by v.published_at desc limit 3;
-- other channels using "kamera aus" in closer
select c.title, count(*) from analysis_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id where lower(a.data->>'$.closer') like '%kamera aus%' group by 1 order by 2 desc;
