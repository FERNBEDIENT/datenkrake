-- Most uploads by one channel on one calendar day (UTC), Shorts included
select v.channel_id, c.title channel, v.published_at::date as upload_day, count(*) uploads,
  count(*) filter (where v.is_short) shorts, min(v.id) example_id
from videos v join channels c on c.id=v.channel_id
group by all order by uploads desc limit 6;
