-- Oldest and youngest channel by first video's published_at (channels.created_at is NULL)
with f as (select channel_id, min(published_at) first_upload, count(*) n from videos group by 1)
select f.channel_id, c.title channel, f.first_upload, f.n videos,
  (select v.id from videos v where v.channel_id=f.channel_id order by published_at limit 1) first_video_id,
  (select v.title from videos v where v.channel_id=f.channel_id order by published_at limit 1) first_video_title
from f join channels c on c.id=f.channel_id order by first_upload;
