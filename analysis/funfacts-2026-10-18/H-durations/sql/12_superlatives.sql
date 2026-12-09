-- Longest videos (any), longest livestream
select v.id, c.title ch, v.title, duration_s, was_livestream, published_at::date
from videos v join channels c on c.id = v.channel_id where not is_short order by duration_s desc limit 3;
select v.id, c.title ch, v.title, duration_s from videos v join channels c on c.id = v.channel_id
where was_livestream order by duration_s desc limit 1;
-- Longest non-livestream after the 10 h one
select v.id, c.title ch, v.title, duration_s from videos v join channels c on c.id = v.channel_id
where not is_short and not was_livestream order by duration_s desc limit 2;
-- Shortest long-form: 61 s is the floor by construction (<= 60 s is flagged is_short)
select count(*) n_61s from videos where not is_short and not was_livestream and duration_s = 61;
select v.id, c.title ch, v.title, published_at::date from videos v join channels c on c.id = v.channel_id
where not is_short and not was_livestream and duration_s = 61 order by published_at limit 1;
-- Shortest livestream
select v.id, c.title ch, v.title, duration_s from videos v join channels c on c.id = v.channel_id
where was_livestream order by duration_s limit 2;
-- Channel medians, long-form, >= 50 videos
select c.id, c.title, count(*) n, round(median(duration_s)/60.0, 1) median_min
from videos v join channels c on c.id = v.channel_id where not is_short and not was_livestream
group by 1, 2 having n >= 50 order by median_min desc;
-- Videos of one hour or more
select count(*) n_1h_plus, count(*) filter (where was_livestream) live from videos where duration_s >= 3600;
-- channel ids for the channels named in CANDIDATES.md
select id, title from channels where title like 'Flotomation%' or title in ('Tipps, Tests & News', 'SmarthomeAssistent', 'Techpool', 'Steuer dein Leben', 'Stecker Checker') or title like 'SmartH_tte';
