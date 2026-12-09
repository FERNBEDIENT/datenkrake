-- B023: long-form title length by year, pooled and within channel
create temp table t as select channel_id, year(published_at) y, length(title) L from videos where not is_short and year(published_at)>=2010;
select y, count(*) n, count(distinct channel_id) ch, round(avg(L),1) avgL, median(L) medL from t group by 1 order by 1;
-- within channel: channel-demeaned, year effect via mean of (L - channel mean) per year, then 2026 minus 2010
create temp table d as select y, L - avg(L) over (partition by channel_id) r, channel_id from t;
select y, round(avg(r),1) dm from d group by 1 order by 1;
-- channels present in both 2010-2012 and 2025-2026
select c.title, round(avg(L) filter (where y<=2012),1) early, round(avg(L) filter (where y>=2025),1) late, count(*) filter (where y<=2012) ne
from t join channels c on c.id=t.channel_id group by 1 having count(*) filter (where y<=2012)>=10 and count(*) filter (where y>=2025)>=10;
-- 2021 vs 2026 within channel (channels with >=10 in both)
select round(avg(l26-l21),1) diff, count(*) nch from (select channel_id, avg(L) filter (where y=2021) l21, avg(L) filter (where y=2026) l26 from t group by 1 having count(*) filter (where y=2021)>=10 and count(*) filter (where y=2026)>=10);
