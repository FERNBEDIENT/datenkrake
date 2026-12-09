-- Longest gap between two consecutive public uploads, per channel (top 5).
with d as (select channel_id, id, title, published_at,
             lag(published_at) over (partition by channel_id order by published_at) prev,
             lag(id) over (partition by channel_id order by published_at) prev_id,
             lag(title) over (partition by channel_id order by published_at) prev_title from videos),
g as (select *, date_diff('day', prev, published_at) gap_days from d where prev is not null)
select c.title channel, prev_id, prev_title, prev, g.id, g.title, published_at, gap_days, round(gap_days/365.25,1) gap_years
from g join channels c on c.id=g.channel_id
qualify row_number() over (partition by g.channel_id order by gap_days desc)=1
order by gap_days desc limit 5;
-- years with uploads per channel
select c.title, count(distinct year(published_at)) years_with_uploads, min(year(published_at)) y0, max(year(published_at)) y1
from videos v join channels c on c.id=v.channel_id
where c.id in ('UCe06G4hqXjUlYhB-rDmns4g','UC-5KmnMSdcO0w1ignxi4Ofw') group by 1
