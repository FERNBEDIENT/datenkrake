select custom_slot, count(*), count(distinct video_id) from thumbnails group by 1 order by 1;
select custom_slot, count(*), count(distinct video_id) from video_variants group by 1 order by 1;
-- videos with >=2 distinct thumbnail slots in variants (thumbnail test)
create temp table tt as select video_id from video_variants where custom_slot is not null group by 1 having count(distinct custom_slot)>=2;
select count(*) from tt;
create temp table th as select t.*, ('0x'||phash)::UBIGINT h, lag(('0x'||phash)::UBIGINT) over w ph, lag(width) over w pw, lag(height) over w phh, lag(last_seen_at) over w plast from thumbnails t window w as (partition by video_id order by first_seen_at);
create temp table tr as select th.*, bit_count(xor(h,ph)) hd from th where ph is not null and width=pw and height=phh;
select count(*) n_same_size, count(*) filter (where hd>=18) big, count(distinct video_id) filter (where hd>=18 and video_id not in (select video_id from tt)) big_no_test from tr;
select c.title, count(distinct tr.video_id) from tr join videos v on v.id=tr.video_id join channels c on c.id=v.channel_id where hd>=18 and tr.video_id not in (select video_id from tt) and not v.is_short group by 1 order by 2 desc;
select tr.video_id, v.published_at::date pub, tr.first_seen_at, tr.plast, hd, width from tr join videos v on v.id=tr.video_id where hd>=18 and v.channel_id='UC8RvGxjoMXrUj5g6TTkJMEw' and tr.video_id not in (select video_id from tt) order by tr.first_seen_at;
