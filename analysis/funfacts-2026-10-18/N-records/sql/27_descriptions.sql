-- Longest description (any version we saw), most distinct descriptions on one video,
-- most links (http/https URLs) in one description version
with d as (select video_id, description, length(description) len,
             len(regexp_extract_all(description, 'https?://\S+')) links from video_descriptions)
(select 'longest' kind, d.video_id, c.title channel, v.title, d.len n
 from d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id order by d.len desc limit 4)
union all
(select 'most versions', d.video_id, c.title, v.title, count(*)
 from d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id group by all order by 5 desc limit 4)
union all
(select 'most links', d.video_id, c.title, v.title, max(d.links)
 from d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id group by all order by 5 desc limit 4)
union all
(select 'videos with a description at the 5 000-character limit', null, null, null, count(distinct video_id) from d where len >= 5000);
