-- Most distinct titles YouTube showed us for one video (video_titles)
select v.id, c.title channel, v.title, count(*) titles
from video_titles t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id
group by all order by titles desc limit 5;
