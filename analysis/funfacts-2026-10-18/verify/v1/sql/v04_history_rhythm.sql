-- I101 longest gap between two consecutive uploads per channel
with g as (select c.title ch, v.id, v.title, v.published_at, lag(v.published_at) over (partition by v.channel_id order by v.published_at) prev, lag(v.id) over (partition by v.channel_id order by v.published_at) prev_id from videos v join channels c on c.id=v.channel_id)
select ch, prev_id, id, prev, published_at, date_diff('day', prev, published_at) gap_days from (select *, row_number() over (partition by ch order by published_at-prev desc) rn from g where prev is not null) where rn=1 order by gap_days desc limit 5;
select id,title,published_at from videos where id in ('vvME8t9jKos','fs_qyQEm5Xo');
-- I105 median publish date, 2026 vs 2008-2020, hours
select quantile_disc(published_at,0.5) med, count(*) n from videos;
select count(*) filter (where year(published_at)=2026) y2026, count(*) filter (where year(published_at) between 2008 and 2020) y0820, count(*) filter (where year(published_at)=2026 and is_short) sh2026,
 sum(duration_s) filter (where year(published_at)=2026)/3600.0 h2026, sum(duration_s) filter (where year(published_at) between 2008 and 2019)/3600.0 h0819, min(published_at), max(published_at) from videos;
-- 2026 long-form only vs 2008-2020 long-form
select count(*) filter (where year(published_at)=2026) y2026, count(*) filter (where year(published_at) between 2008 and 2020) y0820 from videos where not is_short;
-- G089 PowerHausAI
select count(*) n, count(*) filter (where dayofweek(timezone('Europe/Berlin', published_at::timestamptz))=0) sundays, min(published_at), max(published_at) from videos v join channels c on c.id=v.channel_id where c.title='PowerHausAI';
with p as (select timezone('Europe/Berlin', published_at::timestamptz) lt, published_at from videos v join channels c on c.id=v.channel_id where c.title='PowerHausAI')
, q as (select date_diff('day', lag(lt::date) over (order by lt), lt::date) gap from p) select gap, count(*) from q group by 1 order by 2 desc;
with p as (select timezone('Europe/Berlin', published_at::timestamptz) lt from videos v join channels c on c.id=v.channel_id where c.title='PowerHausAI') select hour(lt) h, count(*) from p group by 1 order by 1;
-- G093 3 am
with p as (select c.title ch, hour(timezone('Europe/Berlin', v.published_at::timestamptz)) h, year(v.published_at) y from videos v join channels c on c.id=v.channel_id)
select count(*) filter (where h=3) all3, count(*) filter (where h=3 and ch='Tipps, Tests & News') ttn3, count(*) filter (where h<5) all05, count(*) filter (where h<5 and ch='Tipps, Tests & News') ttn05, count(*) filter (where h=3 and ch='Tipps, Tests & News' and y=2026) ttn3_2026, count(*) filter (where ch='Tipps, Tests & News')*1.0/count(*) ttn_share from p;
-- UTC-hour version for comparison
select count(*) filter (where hour(published_at)=3) all3utc, count(*) filter (where hour(published_at)=3 and c.title='Tipps, Tests & News') ttn3utc from videos v join channels c on c.id=v.channel_id
