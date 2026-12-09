-- C007 / O063 support: WeLoveTech thumbnail faces and text by period
create temp table t as
select v.id, v.published_at, v.is_short, (f.data->>'$.faces')::int faces, (f.data->>'$.textWords')::double words, (f.data->>'$.width')::int w,
 (f.data->>'$.biggestFaceFrac')::double bff
from videos v join thumbnail_features f on f.video_id=v.id where v.channel_id='UCvU3GpIlqhoO64SKM53LEYw' and not v.is_short;
select case when published_at < '2025-02-01' then 'pre' else 'post' end p, w=1280 w1280, count(*), round(avg((faces>0)::int),3) face, round(avg(words),1) words, round(avg(bff),4) bff
from t where published_at >= '2024-02-01' and published_at < '2026-02-01' group by all order by 1,2;
select case when published_at < '2025-02-01' then 'pre' else 'post' end p, count(*), round(avg((faces>0)::int),3) face, round(avg(words),1) words
from t where published_at >= '2024-02-01' and published_at < '2026-02-01' group by all order by 1;
select case when published_at < '2025-02-10' then 'pre' else 'post' end p, count(*), round(avg((faces>0)::int),3) face, round(avg(words),1) words from t group by 1;
select strftime(published_at,'%Y-%m') m, count(*), round(avg((faces>0)::int),2) face, round(avg(words),1) words from t where published_at between '2024-10-01' and '2025-05-01' group by 1 order by 1;
