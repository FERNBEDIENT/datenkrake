-- Most thumbnail rows / distinct phashes for one video (thumbnails)
select v.id, c.title channel, v.title, count(*) thumbnail_rows, count(distinct t.phash) distinct_phash
from thumbnails t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id
group by all order by thumbnail_rows desc limit 8;
