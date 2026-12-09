-- H099: median long-form duration by year; within channel 2019-21 vs 2025-26
create temp table t as select channel_id, year(published_at) y, duration_s, was_livestream from videos where not is_short and duration_s is not null and year(published_at)>=2010;
select y, count(*) n, round(median(duration_s)/60,1) med_min, round(100*avg((duration_s>=600)::int),1) pct10 from t where y in (2010,2015,2020,2025,2026) group by 1 order by 1;
select y, round(median(duration_s)/60,1) med_min_nostream, round(100*avg((duration_s>=600)::int),1) from t where not was_livestream and y in (2010,2026) group by 1;
select count(*) nch, count(*) filter (where late>early) longer, round(median(late/early),2) med_ratio, count(*) filter (where l10>e10) more10 from (
 select channel_id, median(duration_s) filter (where y between 2019 and 2021) early, median(duration_s) filter (where y>=2025) late,
  avg((duration_s>=600)::int) filter (where y between 2019 and 2021) e10, avg((duration_s>=600)::int) filter (where y>=2025) l10
 from t group by 1 having count(*) filter (where y between 2019 and 2021)>=20 and count(*) filter (where y>=2025)>=20);
-- duration over 4 h (livestream) excluded check
select y, round(median(duration_s)/60,1) from t where duration_s < 3*3600 and y=2026 group by 1;
