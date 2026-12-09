-- Total  hrs of video in the corpus (duration_s known, Shorts mostly NULL), per channel and per year.
select count(*) videos, count(duration_s) with_duration, round(sum(duration_s)/3600.0, 1) hrs,
       round(sum(duration_s)/86400.0, 1) days_nonstop,
       round(sum(duration_s) filter (where was_livestream)/3600.0, 1) live_hours
from videos;
select c.title, count(*) videos, round(sum(duration_s)/3600.0, 1) hrs,
       round(sum(duration_s)/86400.0, 1) days_nonstop,
       round(100*sum(duration_s)/(select sum(duration_s) from videos), 1) pct_of_corpus
from videos v join channels c on c.id = v.channel_id group by 1 order by  hrs desc limit 5;
select year(published_at) y, round(sum(duration_s)/3600.0) hrs,
       round(sum(duration_s) filter (where was_livestream)/3600.0) live_hours, count(*) videos
from videos group by 1 order by 1;
