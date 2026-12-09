-- G013 weekday share of long-form uploads per channel (Berlin time), channels with >= 50 long-form
create temp table w as select v.channel_id, c.title ch, isodow(timezone('Europe/Berlin', v.published_at::timestamptz)) dow, v.published_at, v.was_livestream from videos v join channels c on c.id=v.channel_id where not v.is_short;
create temp table chs as select channel_id from w group by 1 having count(*)>=50;
select count(*) n_ch from chs;
with s as (select channel_id, dow, count(*)*1.0/sum(count(*)) over (partition by channel_id) sh from w where channel_id in (select * from chs) group by 1,2)
select dow, round(avg(sh)*100,1) mean_pct, round(median(sh)*100,1) med_pct, count(*) filter (where sh<1/7.0) ch_below_17th from s group by 1 order by 1;
-- channels where Monday is not below 1/7
with s as (select ch, channel_id, dow, count(*)*1.0/sum(count(*)) over (partition by channel_id) sh, sum(count(*)) over (partition by channel_id) n from w where channel_id in (select * from chs) group by 1,2,3)
select ch, n, round(sh*100,1) mon from s where dow=1 order by mon desc limit 8;
-- pooled
select dow, round(count(*)*100.0/sum(count(*)) over (),1) from w where channel_id in (select * from chs) group by 1 order by 1;
-- recent 2 years, channel weighted, channels with >=20 long in window
with r as (select * from w where published_at>='2024-10-18'), c2 as (select channel_id from r group by 1 having count(*)>=20),
s as (select channel_id, dow, count(*)*1.0/sum(count(*)) over (partition by channel_id) sh from r where channel_id in (select * from c2) group by 1,2)
select dow, round(avg(sh)*100,1), count(*) from s group by 1 order by 1;
-- does it hold in UTC too
with s as (select channel_id, isodow(published_at) dow, count(*)*1.0/sum(count(*)) over (partition by channel_id) sh from videos where not is_short and channel_id in (select * from chs) group by 1,2)
select dow, round(avg(sh)*100,1) from s group by 1 order by 1;
-- shorts
with s as (select v.channel_id, isodow(timezone('Europe/Berlin', v.published_at::timestamptz)) dow, count(*)*1.0/sum(count(*)) over (partition by v.channel_id) sh from videos v where is_short and channel_id in (select channel_id from videos where is_short group by 1 having count(*)>=50) group by 1,2)
select dow, round(avg(sh)*100,1) from s group by 1 order by 1
