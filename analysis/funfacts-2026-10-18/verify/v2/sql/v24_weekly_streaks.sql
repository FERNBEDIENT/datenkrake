SET TimeZone='UTC';
create temp table w as select distinct channel_id, date_trunc('week', timezone('Europe/Berlin', published_at::timestamptz)::timestamp) wk, bool_or(not is_short) over (partition by channel_id, date_trunc('week', timezone('Europe/Berlin', published_at::timestamptz)::timestamp)) has_lf from videos;
create temp table g as select channel_id, wk, wk - (row_number() over (partition by channel_id order by wk)) * interval 7 day grp from (select distinct channel_id, wk from w);
create temp table s as select channel_id, min(wk) s, max(wk) e, count(*) n from g group by channel_id, grp;
select c.title, s, e, n from s join channels c on c.id=s.channel_id order by n desc limit 6;
-- currently alive (last week = week of export or the one before)
select c.title, s, e, n from s join channels c on c.id=s.channel_id where e >= '2026-10-05' order by n desc limit 4;
-- long-form only
create temp table g2 as select channel_id, wk, wk - (row_number() over (partition by channel_id order by wk)) * interval 7 day grp from (select distinct channel_id, wk from w where has_lf);
select c.title, min(wk), max(wk), count(*) n from g2 join channels c on c.id=g2.channel_id group by c.title, channel_id, grp order by n desc limit 5;
select id, title, published_at from videos where id='Y6Y_IEESrWg';
