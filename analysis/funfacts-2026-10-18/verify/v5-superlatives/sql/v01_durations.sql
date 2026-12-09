-- longest videos overall, with flags
select v.id, c.title ch, v.title, v.duration_s, v.is_short, v.was_livestream from videos v join channels c on c.id=v.channel_id
order by v.duration_s desc nulls last limit 6
;
-- longest flagged livestream; count of livestreams
select v.id, c.title ch, v.title, v.duration_s, (select count(*) from videos where was_livestream) n_ls from videos v join channels c on c.id=v.channel_id
where v.was_livestream order by v.duration_s desc nulls last limit 3
;
-- shortest non-short (any), and shortest non-short non-livestream
select v.id, c.title ch, v.title, v.duration_s, v.was_livestream from videos v join channels c on c.id=v.channel_id
where not v.is_short and v.duration_s is not null order by v.duration_s, v.published_at limit 5
;
select duration_s, count(*) n, min(id) from videos where not is_short and not was_livestream and duration_s is not null group by 1 order by 1 limit 3
;
select v.id, c.title ch, v.title, v.published_at from videos v join channels c on c.id=v.channel_id where not is_short and not was_livestream and duration_s=61 order by published_at
;
-- longest short
select count(*) shorts, count(duration_s) with_dur, max(duration_s) mx, count(*) filter (where duration_s=(select max(duration_s) from videos where is_short)) n_at_max from videos where is_short
;
select v.id, c.title ch, v.title, v.duration_s, v.published_at from videos v join channels c on c.id=v.channel_id where is_short and duration_s=60 order by published_at
;
-- shorts with duration > 60? (is_short via tab)
select count(*) from videos where is_short and duration_s>60
