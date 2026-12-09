-- H149 livestream hours per year (was_livestream, long-form), and the same with streams >= 1 h only
select year(published_at) y, count(*) n, round(sum(duration_s)/3600.0,1) h, median(duration_s)/60 med_min, count(*) filter (where duration_s>=3600) n_1h, round(sum(duration_s) filter (where duration_s>=3600)/3600.0,1) h_1h, count(distinct channel_id) chs
from videos where was_livestream and not is_short and year(published_at) between 2017 and 2023 group by 1 order by 1;
-- 2020 by channel
select c.title, count(*), round(sum(duration_s)/3600.0,1) h from videos v join channels c on c.id=v.channel_id where was_livestream and not is_short and year(published_at)=2020 group by 1 order by 3 desc limit 5;
-- 2019 and 2021 by channel
select year(published_at) y, c.title, round(sum(duration_s)/3600.0,1) h from videos v join channels c on c.id=v.channel_id where was_livestream and not is_short and year(published_at) in (2019,2021) group by 1,2 order by 1,3 desc;
-- total long-form hours per year for context
select year(published_at) y, round(sum(duration_s)/3600.0,0) h_all, count(distinct channel_id) active from videos where not is_short and year(published_at) between 2018 and 2022 group by 1 order by 1
