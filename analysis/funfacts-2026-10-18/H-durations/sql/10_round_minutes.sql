-- Do long-form videos land on a full minute (mm:00) more often than chance (1 in 60)?
select count(*) n, count(*) filter (where duration_s % 60 = 0) on_full_minute,
       round(count(*)/60.0, 1) expected,
       round(count(*) filter (where duration_s % 60 = 0)/(count(*)/60.0), 2) ratio
from videos where not is_short and not was_livestream and duration_s between 120 and 3600;
-- specific round marks vs the average of the 10 neighbouring seconds (+-5 s)
select r,
  (select count(*) from videos where not is_short and not was_livestream and duration_s = r) exact,
  (select count(*) from videos where not is_short and not was_livestream
     and duration_s between r-5 and r+5 and duration_s <> r)/10.0 neighbour_avg
from (select unnest([300, 480, 600, 900, 1200]) r) order by r;
