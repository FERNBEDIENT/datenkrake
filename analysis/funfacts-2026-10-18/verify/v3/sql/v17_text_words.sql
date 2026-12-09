-- C075: thumbnail text words per channel, long-form
select c.title, count(*) n, round(avg((f.data->>'$.textWords')::double),1) words, round(avg(((f.data->>'$.textWords')::int=0)::int),3) notext,
 round(median((f.data->>'$.textWords')::double),1) med
from videos v join thumbnail_features f on f.video_id=v.id join channels c on c.id=v.channel_id where not v.is_short group by 1 having count(*)>=30 order by words desc;
select c.title, count(*) n, round(avg((f.data->>'$.textWords')::double),1) words, round(avg(((f.data->>'$.textWords')::int=0)::int),3) notext
from videos v join thumbnail_features f on f.video_id=v.id join channels c on c.id=v.channel_id where not v.is_short and v.published_at>='2025-01-01' group by 1 having count(*)>=30 order by words desc limit 5;
