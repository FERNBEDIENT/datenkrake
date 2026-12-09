-- Most and fewest videos per channel in our videos table (Shorts included), with Shorts split out
select v.channel_id, c.title channel, count(*) videos, count(*) filter (where v.is_short) shorts,
  count(*) filter (where not v.is_short) long_form
from videos v join channels c on c.id=v.channel_id group by all order by videos desc;
