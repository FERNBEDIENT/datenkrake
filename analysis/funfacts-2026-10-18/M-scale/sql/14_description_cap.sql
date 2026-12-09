-- Descriptions at YouTube's 5000-character limit; longest and shortest.
select c.title as channel, d.video_id, v.title, length(d.description) as chars
from video_descriptions d join videos v on v.id = d.video_id join channels c on c.id = v.channel_id
where length(d.description) = (select max(length(description)) from video_descriptions) order by channel;
select d.video_id, c.title as channel, v.title, v.is_short, length(d.description) as chars, d.description
from video_descriptions d join videos v on v.id = d.video_id join channels c on c.id = v.channel_id
order by chars, d.video_id limit 5;
select d.video_id, c.title as channel, v.title, length(d.description) as chars, d.description
from video_descriptions d join videos v on v.id = d.video_id join channels c on c.id = v.channel_id
where not v.is_short order by chars limit 3;
select median(length(description)) as median_chars from video_descriptions;
