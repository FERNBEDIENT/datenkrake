-- G091: most uploads by one channel in one day (UTC day and Berlin day)
select c.title, published_at::date d, count(*) n, count(*) filter (where is_short) shorts, min(published_at), max(published_at) from videos v join channels c on c.id=v.channel_id group by 1,2 order by n desc limit 4;
select (timezone('Europe/Berlin', published_at::timestamptz))::date d, count(*) n from videos v group by 1 order by 2 desc limit 3;
select published_at::date d, count(*) from videos group by 1 order by 2 desc limit 3;
select count(*) filter (where title ilike '%IFA 2026%') ifa, count(*) from videos where channel_id='UCmFmdM1ZMo0xJW-A4vMrcfw' and published_at::date='2026-09-07';
