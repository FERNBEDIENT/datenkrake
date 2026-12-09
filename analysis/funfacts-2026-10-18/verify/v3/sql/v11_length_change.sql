-- H043: first 50 vs last 50 long videos per channel, median duration
create temp table t as select channel_id, duration_s, row_number() over (partition by channel_id order by published_at) rn, count(*) over (partition by channel_id) n, published_at
 from videos where not is_short and duration_s is not null;
select c.title, max(n) n, round(median(duration_s) filter (where rn<=50)/60,1) first50, round(median(duration_s) filter (where rn>n-50)/60,1) last50,
 round(median(duration_s) filter (where rn>n-50)/median(duration_s) filter (where rn<=50),2) ratio
from t join channels c on c.id=t.channel_id group by 1 having max(n)>=100 order by ratio limit 6;
select year(published_at) y, count(*), round(median(duration_s)/60,1) from t where channel_id='UCGhqHo8Qfv1WSqFvK2eLugA' group by 1 order by 1;
select min(published_at), max(published_at) from t where channel_id='UCGhqHo8Qfv1WSqFvK2eLugA' and rn<=50;
