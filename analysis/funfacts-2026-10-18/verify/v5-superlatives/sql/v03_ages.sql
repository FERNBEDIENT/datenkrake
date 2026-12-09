with f as (select channel_id, min(published_at) first_pub, arg_min(id, published_at) vid from videos group by 1)
select f.*, c.title from f join channels c on c.id=f.channel_id order by first_pub limit 3
;
with f as (select channel_id, min(published_at) first_pub, arg_min(id, published_at) vid from videos group by 1)
select f.*, c.title, (select title from videos where id=f.vid) vt from f join channels c on c.id=f.channel_id order by first_pub desc limit 3
;
select id, title, published_at from videos order by published_at limit 3
;
select count(distinct channel_id) from videos
