select v.channel_id, c.title, published_at::date d, count(*) n, count(*) filter (where is_short) shorts, min(v.first_seen_at), max(v.first_seen_at) from videos v join channels c on c.id=v.channel_id group by all order by n desc limit 4
;
select v.channel_id, c.title, count(*) n, count(*) filter (where is_short) shorts from videos v join channels c on c.id=v.channel_id group by all order by n desc limit 2
;
select v.channel_id, c.title, count(*) n from videos v join channels c on c.id=v.channel_id group by all order by n limit 3
