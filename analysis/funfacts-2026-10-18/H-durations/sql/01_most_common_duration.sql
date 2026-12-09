-- Most common exact duration among long-form videos (no Shorts, no livestreams),
-- the neighbourhood around 8:00, and how many channels publish at 8:01/8:02.
select duration_s, count(*) n from videos
where not is_short and not was_livestream group by 1 order by 2 desc limit 5;
select duration_s, count(*) n from videos
where not is_short and not was_livestream and duration_s between 475 and 486 group by 1 order by 1;
select count(*) n_481_482, count(distinct channel_id) channels from videos
where not is_short and not was_livestream and duration_s in (481, 482);
-- including livestreams
select duration_s, count(*) n from videos where not is_short group by 1 order by 2 desc limit 3;
