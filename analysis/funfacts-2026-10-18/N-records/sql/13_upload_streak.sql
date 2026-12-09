-- Longest run of consecutive ISO weeks with at least one upload (Shorts included), per channel
with w as (select distinct channel_id, date_trunc('week', published_at) wk from videos),
g as (select channel_id, wk, wk - (row_number() over (partition by channel_id order by wk))::int * interval 7 day grp from w),
r as (select channel_id, count(*) as weeks, min(wk) from_wk, max(wk) to_wk from g group by channel_id, grp)
select r.channel_id, c.title channel, weeks, from_wk, to_wk
from r join channels c on c.id=r.channel_id
qualify row_number() over (partition by r.channel_id order by weeks desc)=1
order by weeks desc limit 8;
