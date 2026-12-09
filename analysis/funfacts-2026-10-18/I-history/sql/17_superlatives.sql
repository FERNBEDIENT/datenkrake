-- Oldest/youngest channel, longest video, first "Smart Home" title, busiest channel-year, most years with uploads.
select c.title, c.id, min(v.published_at) first_upload, arg_min(v.id, v.published_at) first_id, arg_min(v.title, v.published_at) first_title
from videos v join channels c on c.id=v.channel_id group by all order by first_upload;
select c.title, v.id, v.title, v.duration_s, round(v.duration_s/3600.0,2) h from videos v join channels c on c.id=v.channel_id order by duration_s desc nulls last limit 1;
select c.title, v.id, v.published_at, v.title from videos v join channels c on c.id=v.channel_id where regexp_matches(v.title,'(?i)smart ?-?home') order by published_at limit 1;
select c.title, year(published_at) y, count(*) n, sum(is_short::int) shorts from videos v join channels c on c.id=v.channel_id group by all order by n desc limit 1;
select c.title, count(distinct year(published_at)) yrs from videos v join channels c on c.id=v.channel_id group by 1 order by yrs desc limit 2
