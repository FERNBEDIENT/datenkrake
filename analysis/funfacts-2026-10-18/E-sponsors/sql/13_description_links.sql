-- Current description per video (latest last_seen_at), http(s) links counted
with d as (select video_id, arg_max(description, last_seen_at) descr from video_descriptions group by 1)
select c.title ch, count(*) n_longform, median(length(descr)) median_chars, median(len(regexp_extract_all(descr, 'https?://\S+'))) median_links
from d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id where not v.is_short
group by 1 having count(*)>=30 order by median_links desc limit 5;
with d as (select video_id, arg_max(description, last_seen_at) descr from video_descriptions group by 1)
select d.video_id, c.title ch, v.title, length(descr) chars, len(regexp_extract_all(descr, 'https?://\S+')) links
from d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id order by links desc limit 3;
with d as (select video_id, arg_max(description, last_seen_at) descr from video_descriptions group by 1)
select count(*) n_descriptions, count(*) filter (where length(descr)=5000) at_5000_char_limit,
 round(median(len(regexp_extract_all(descr, 'https?://\S+'))),1) median_links_all from d;
