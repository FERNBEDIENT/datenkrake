-- H095: most common exact duration among long videos
select duration_s, count(*) n, count(distinct channel_id) ch from videos where not is_short and duration_s is not null group by 1 order by 2 desc, 1 limit 8;
select count(*) from videos where not is_short and duration_s is not null;
select duration_s, count(*) from videos where not is_short and duration_s between 470 and 495 group by 1 order by 1;
select c.title, count(*) from videos v join channels c on c.id=v.channel_id where not is_short and duration_s in (481,482) group by 1 order by 2 desc limit 4;
-- 8-minute window: 480..489 vs 470..479
select count(*) filter (where duration_s between 480 and 489) a, count(*) filter (where duration_s between 470 and 479) b, count(*) filter (where duration_s between 490 and 499) c from videos where not is_short;
-- excluding Steuer dein Leben
select duration_s, count(*) n from videos where not is_short and duration_s is not null and channel_id<>'UC6tOdC66bmw1PTYZ9Mxup0g' group by 1 order by 2 desc limit 4;
