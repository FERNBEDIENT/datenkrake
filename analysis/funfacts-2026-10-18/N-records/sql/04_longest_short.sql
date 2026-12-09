-- Longest Short; only 371 of 8 198 Shorts have duration_s
select v.id, c.title channel, v.title, v.duration_s, v.published_at, count(*) over (partition by v.duration_s) as ties,
  (select count(*) from videos where is_short and duration_s is not null) shorts_with_duration
from videos v join channels c on c.id=v.channel_id
where v.is_short and v.duration_s is not null
order by v.duration_s desc limit 5;
