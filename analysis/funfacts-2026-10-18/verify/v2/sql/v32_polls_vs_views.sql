create temp table s as select video_id, count(*) n, max(views) mx, count(views) nv from video_stats group by 1;
select count(*) filter (where n>mx) more, count(*) total from s;
select count(*) from videos v left join s on s.video_id=v.id;
select c.title, count(*) from s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id where n>mx group by 1 order by 2 desc limit 5;
select s.*, v.title, c.title, v.was_livestream, v.is_short from s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id where s.video_id in ('y2ETEYAS62M','OJDhrVzzYMs');
-- how many of these: all-zero views (missing field)?
select count(*) from s where n>mx and mx=0;
select sum(v.was_livestream::int), sum(v.is_short::int), count(*) from s join videos v on v.id=s.video_id where n>mx;
