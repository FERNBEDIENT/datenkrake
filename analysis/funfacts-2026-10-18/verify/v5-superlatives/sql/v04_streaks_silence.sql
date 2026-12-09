-- consecutive Monday-start UTC weeks with >=1 upload (all videos incl. Shorts)
with w as (select distinct channel_id, date_trunc('week', published_at)::date wk from videos),
g as (select channel_id, wk, wk - (row_number() over (partition by channel_id order by wk) * 7)::int grp from w),
s as (select channel_id, grp, count(*) n_weeks, min(wk) s, max(wk) e from g group by all)
select s.*, c.title from s join channels c on c.id=s.channel_id order by n_weeks desc limit 5
;
-- longest streak still running (ending in the export week 2026-10-12)
with w as (select distinct channel_id, date_trunc('week', published_at)::date wk from videos),
g as (select channel_id, wk, wk - (row_number() over (partition by channel_id order by wk) * 7)::int grp from w),
s as (select channel_id, grp, count(*) n_weeks, min(wk) s, max(wk) e from g group by all)
select s.*, c.title from s join channels c on c.id=s.channel_id where e = date '2026-10-12' order by n_weeks desc limit 3
;
-- same, long-form only (for robustness note)
with w as (select distinct channel_id, date_trunc('week', published_at)::date wk from videos where not is_short),
g as (select channel_id, wk, wk - (row_number() over (partition by channel_id order by wk) * 7)::int grp from w),
s as (select channel_id, grp, count(*) n_weeks, min(wk) s, max(wk) e from g group by all)
select s.*, c.title from s join channels c on c.id=s.channel_id order by n_weeks desc limit 3
;
-- Steuer dein Leben around the break
select date_trunc('week', published_at)::date wk, count(*) from videos where channel_id='UC6tOdC66bmw1PTYZ9Mxup0g' and published_at >= '2026-07-20' group by 1 order by 1
;
-- longest gap between consecutive uploads
with x as (select channel_id, id, title, published_at, lag(published_at) over (partition by channel_id order by published_at) prev_at, lag(id) over (partition by channel_id order by published_at) prev_id from videos)
select x.channel_id, c.title ch, prev_id, prev_at, x.id, x.published_at, epoch(published_at-prev_at)/86400 gap_d from x join channels c on c.id=x.channel_id where prev_at is not null order by gap_d desc limit 4
;
-- longest current silence
select c.title, v.channel_id, max(published_at) last_pub, arg_max(v.id, published_at) vid, epoch(timestamp '2026-10-18 22:08' - max(published_at))/86400 d from videos v join channels c on c.id=v.channel_id group by all order by d desc limit 3
;
select id, title, published_at from videos where channel_id='UCrtm7z0VFSjLSMMgjHTOcGA' order by published_at desc limit 3
