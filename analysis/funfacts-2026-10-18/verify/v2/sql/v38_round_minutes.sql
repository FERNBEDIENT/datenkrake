create temp table d as select duration_s s from videos where not is_short and duration_s between 120 and 3600;
select count(*) n, sum((s%60=0)::int) full_min, round(sum(case when s%60=0 then 0 end),1) from d;
-- expected: average count of neighbouring seconds (+-1..5 s) at each full minute
create temp table h as select s, count(*) c from d group by 1;
select sum(coalesce((select c from h where h.s=m),0)) obs, sum((select coalesce(sum(c),0) from h where h.s between m-5 and m+5 and h.s<>m)/10.0) exp from range(120, 3601, 60) r(m);
select s, coalesce(c,0) from range(470, 491) r(s) left join h using(s) order by s;
