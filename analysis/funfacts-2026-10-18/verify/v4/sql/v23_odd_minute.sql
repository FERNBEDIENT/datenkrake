-- G092: most-used exact clock minute (Berlin local) per channel
with v as (select c.title ch, strftime(timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ), '%H:%M') hm, v.is_short, v.published_at from videos v join channels c on c.id=v.channel_id),
g as (select ch, hm, count(*) n, sum(is_short::INT) shorts, min(published_at) first_, max(published_at) last_ from v group by 1,2)
select * from g order by n desc limit 10;
select count(*) total, sum(is_short::INT) shorts, count(*) filter (where year(published_at)=2026 and is_short) shorts26,
  count(*) filter (where year(published_at)=2026 and is_short and strftime(timezone('Europe/Berlin', published_at::TIMESTAMPTZ), '%H:%M')='07:22') at0722_26,
  count(*) filter (where strftime(timezone('Europe/Berlin', published_at::TIMESTAMPTZ), '%H:%M')='07:22') at0722,
  count(*) filter (where strftime(published_at, '%H:%M') in ('05:22','06:22')) utc_0522_0622
from videos v join channels c on c.id=v.channel_id where c.title='pixeledi Tech Hub';
