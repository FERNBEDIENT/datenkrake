-- Shortest video that is not a Short (is_short = false)
select v.id, c.title channel, v.title, v.duration_s, v.was_livestream, v.published_at,
  count(*) over (partition by v.duration_s, v.was_livestream) as ties
from videos v join channels c on c.id=v.channel_id
where not v.is_short and v.duration_s is not null
order by v.duration_s asc limit 8;
