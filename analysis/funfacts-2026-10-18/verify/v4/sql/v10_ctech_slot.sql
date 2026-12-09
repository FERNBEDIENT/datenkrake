-- G040: CTech&Media publishing clock time, Berlin local
with v as (select v.id, v.published_at, timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ) loc, v.is_short from videos v join channels c on c.id=v.channel_id where c.title='CTech&Media')
select year(published_at) y, count(*) n, sum((strftime(loc,'%H:%M')='16:30')::INT) at1630, sum((strftime(loc,'%H:%M')='10:00')::INT) at1000,
  sum((dayofweek(loc)=3)::INT) wed, sum((dayofweek(loc)=0)::INT) sun, sum(is_short::INT) shorts,
  sum((strftime(published_at,'%H:%M')='16:30')::INT) utc1630
from v group by 1 order by 1;
with v as (select timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ) loc, v.published_at from videos v join channels c on c.id=v.channel_id where c.title='CTech&Media')
select count(*) filter (where year(published_at) between 2013 and 2023) n1323, count(*) filter (where year(published_at) between 2013 and 2023 and strftime(loc,'%H:%M')='16:30') a1630,
  count(*) filter (where year(published_at) between 2013 and 2023 and dayofweek(loc)=3) wed, count(*) total,
  min(published_at) filter (where strftime(loc,'%H:%M')='10:00') first1000, max(published_at) filter (where strftime(loc,'%H:%M')='16:30') last1630 from v;
;
with v as (select timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ) loc, v.published_at from videos v join channels c on c.id=v.channel_id where c.title='CTech&Media' and year(published_at) between 2013 and 2023)
select count(*) filter (where strftime(loc,'%H:%M')='16:30' and dayofweek(loc)=3) wed1630, count(*) filter (where hour(loc)=16) hour16 from v;
-- hour-of-day entropy (Berlin) over the last two years, channels with >= 40 uploads, all uploads incl. shorts
with v as (select c.title ch, hour(timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ)) h from videos v join channels c on c.id=v.channel_id where v.published_at >= '2024-10-18'),
p as (select ch, h, count(*) n from v group by 1,2), t as (select ch, sum(n) tot from p group by 1)
select ch, tot, round(-sum(n/tot*log2(n/tot)),2) entropy from p join t using (ch) where tot>=40 group by ch, tot order by entropy limit 6;
