-- Oldest video in the corpus
select v.id, c.title channel, v.title, v.published_at, v.duration_s
from videos v join channels c on c.id=v.channel_id order by v.published_at limit 5;
