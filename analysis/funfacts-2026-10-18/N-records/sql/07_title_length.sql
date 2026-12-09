-- Longest and shortest current title (videos.title, characters)
(select 'longest' kind, v.id, c.title channel, v.title, length(v.title) chars
 from videos v join channels c on c.id=v.channel_id order by chars desc limit 5)
union all
(select 'shortest', v.id, c.title, v.title, length(v.title)
 from videos v join channels c on c.id=v.channel_id order by length(v.title) asc limit 8);
