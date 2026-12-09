-- E084: links per current description (latest version per video)
create temp table d as select vd.video_id, arg_max(vd.description, vd.last_seen_at) descr from video_descriptions vd group by 1;
create temp table l as select d.video_id, v.channel_id, v.is_short, len(regexp_extract_all(d.descr, 'https?://')) links, length(d.descr) chars from d join videos v on v.id=d.video_id;
select count(*) n, median(links) med_all, median(links) filter (where not is_short) med_long from l;
select c.title, count(*) n, median(links) med, max(links) mx from l join channels c on c.id=l.channel_id where not is_short group by 1 order by med desc limit 5;
select l.video_id, c.title, v.title, links, chars from l join channels c on c.id=l.channel_id join videos v on v.id=l.video_id order by links desc limit 5;
