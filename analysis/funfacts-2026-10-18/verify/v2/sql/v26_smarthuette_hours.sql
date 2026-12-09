select c.title, count(*) n, sum(duration_s)/3600.0 h, sum(was_livestream::int) live, median(duration_s)/60 med_min, count(duration_s) with_dur from videos v join channels c on c.id=v.channel_id where published_at>='2026-01-01' group by 1 order by h desc nulls last limit 5;
select count(*), sum(was_livestream::int), min(published_at), max(published_at), sum((duration_s>=3600)::int) over1h from videos where channel_id='UCkiS_mf8Y6YkkVThPIn8uDQ';
-- shorts with duration (<=60s) can't change ranking: pixeledi shorts max hours
select count(*)*60/3600.0 max_short_hours from videos where channel_id='UCJyUUL1IvGZCMTKK_nAIINA' and is_short and published_at>='2026-01-01';
