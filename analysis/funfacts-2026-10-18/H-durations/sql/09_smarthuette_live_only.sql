-- SmartHuette (channel id looked up by title): every video is a livestream,  hrs in 2026 vs other channels.
select c.id, c.title, count(*) n, count(*) filter (where was_livestream) live,
       round(median(duration_s)/60.0, 1) median_min, round(sum(duration_s)/3600.0, 1) hrs,
       min(published_at)::date first_pub
from videos v join channels c on c.id = v.channel_id where c.title like 'SmartH_tte' group by 1, 2;
select c.title, count(*) n, round(sum(duration_s)/3600.0, 1) hours_2026
from videos v join channels c on c.id = v.channel_id
where published_at >= '2026-01-01' group by 1 order by hours_2026 desc limit 5;
-- channels where every video is flagged livestream
select c.title, count(*) n from videos v join channels c on c.id = v.channel_id
group by 1 having bool_and(was_livestream) order by n desc;
