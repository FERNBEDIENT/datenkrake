-- Longest regular video (not a Short, not a livestream), by videos.duration_s
select v.id, c.title channel, v.title, v.duration_s, round(v.duration_s/3600.0,2) as hrs, v.published_at
from videos v join channels c on c.id=v.channel_id
where not v.is_short and not v.was_livestream and v.duration_s is not null
order by v.duration_s desc limit 5;
