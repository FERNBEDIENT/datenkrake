-- C031: channel mean thumbnail brightness / warmRatio, long-form, channels >=30
create temp table t as select v.channel_id, year(v.published_at) y, (f.data->>'$.brightness')::double b, (f.data->>'$.warmRatio')::double w
from videos v join thumbnail_features f on f.video_id=v.id where not v.is_short;
select c.title, count(*) n, round(avg(b),3) b, round(median(b),3) bmed, round(avg(w),3) warm from t join channels c on c.id=t.channel_id group by 1 having count(*)>=30 order by b;
select y, count(*), round(avg(b),3) from t where channel_id='UC9rJWdu8-jyyxo73DPevpKg' group by 1 order by 1;
