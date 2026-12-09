-- L116: community posts per channel, with newest published_text
select c.title, count(p.id) posts, string_agg(distinct p.published_text, ', ') texts, max(p.captured_at) last_capture
from channels c left join channel_posts p on p.channel_id=c.id where c.title in ('Tipps, Tests & News','c''t 3003','appgefahren','Spiel und Zeug','simon42') group by 1;
select count(*) filter (where n=0) zero_channels, count(*) from (select c.id, count(p.id) n from channels c left join channel_posts p on p.channel_id=c.id group by 1);
select c.title from channels c where not exists (select 1 from channel_posts p where p.channel_id=c.id);
