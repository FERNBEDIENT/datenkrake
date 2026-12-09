-- C008: share of long-form thumbnails with >=1 face, before/after split, for named channels
with t as (
 select c.title, v.published_at, (tf.data->>'$.faces')::INT faces, (tf.data->>'$.width')::INT w
 from thumbnail_features tf join videos v on v.id=tf.video_id join channels c on c.id=v.channel_id
 where not v.is_short)
select title, case when published_at < '2025-06-08' then 'before' else 'after' end side, count(*) n, round(avg((faces>0)::INT),3) face_share,
  round(avg(case when w=1280 then (faces>0)::INT end),3) face1280, min(published_at), max(published_at)
from t where title like 'Daniel%' group by 1,2 order by 2 desc;
-- yearly profile for Daniel
select year(v.published_at) y, count(*) n, round(avg(((tf.data->>'$.faces')::INT>0)::INT),2) face
from thumbnail_features tf join videos v on v.id=tf.video_id join channels c on c.id=v.channel_id
where not v.is_short and c.title like 'Daniel%' group by 1 order by 1;
-- the other channels
with t as (select c.title, v.published_at p, ((tf.data->>'$.faces')::INT>0)::INT f from thumbnail_features tf join videos v on v.id=tf.video_id join channels c on c.id=v.channel_id where not v.is_short)
select 'SHY' ch, p<'2020-03-01' b, count(*), round(avg(f),2) from t where title='SmartHome yourself' group by 1,2
union all select 'appg', p<'2026-01-01', count(*), round(avg(f),2) from t where title='appgefahren' group by 1,2
union all select 'Techpool', p<'2021-09-01', count(*), round(avg(f),2) from t where title='Techpool' group by 1,2 order by 1,2;
-- distribution of the face count / earliest year of Daniel's videos
select min(published_at) from videos v join channels c on c.id=v.channel_id where c.title like 'Daniel%';
