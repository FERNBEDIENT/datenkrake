-- Livestream  hrs per year (was_livestream, includes premieres, see caveat).
select year(published_at) y, count(*) n, count(distinct channel_id) channels,
       round(sum(duration_s)/3600.0) hrs, round(median(duration_s)/60.0) median_min
from videos where was_livestream and year(published_at) between 2017 and 2026 group by 1 order by 1;
select c.title, count(*) n, round(sum(duration_s)/3600.0) hrs
from videos v join channels c on c.id = v.channel_id
where was_livestream and year(published_at) = 2020 group by 1 order by  hrs desc limit 5;
