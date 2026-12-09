-- H016: videos just above vs just below 8:00
with v as (select v.*, c.title ch from videos v join channels c on c.id=v.channel_id where not is_short and duration_s is not null)
select case when year(published_at)>=2022 then '2022+' when year(published_at)>=2020 then '2020-21' else '<2020' end era,
  sum((duration_s between 450 and 479)::INT) below, sum((duration_s between 480 and 509)::INT) above,
  sum((duration_s between 420 and 449)::INT) b2, sum((duration_s between 510 and 539)::INT) a2, count(*) n
from v group by 1 order by 1;
-- per channel 2022+
with v as (select v.*, c.title ch from videos v join channels c on c.id=v.channel_id where not is_short and duration_s is not null and year(published_at)>=2022),
p as (select ch, sum((duration_s between 450 and 479)::INT) below, sum((duration_s between 480 and 509)::INT) above from v group by 1)
select ch, below, above from p where below+above>0 order by above-below desc;
with v as (select v.*, c.title ch from videos v join channels c on c.id=v.channel_id where not is_short and duration_s is not null and year(published_at)>=2022),
p as (select ch, sum((duration_s between 450 and 479)::INT) below, sum((duration_s between 480 and 509)::INT) above from v group by 1)
select count(*) filter (where below+above>0) channels, count(*) filter (where above>below) up, count(*) filter (where above<below) down, count(*) filter (where above=below and above>0) tie from p;
-- control: same comparison at other minute marks (6:00, 7:00, 9:00, 10:00), 2022+
with v as (select duration_s from videos where not is_short and duration_s is not null and year(published_at)>=2022)
select m, sum((duration_s between m*60-30 and m*60-1)::INT) below, sum((duration_s between m*60 and m*60+29)::INT) above
from v, (select unnest([5,6,7,8,9,10,11,12]) m) group by m order by m;
