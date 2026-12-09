-- Most liked video (max likes ever observed; likes only exist from June 2026)
with m as (select video_id, max(likes) likes from video_stats where likes is not null group by 1)
select m.video_id, c.title channel, v.title, v.published_at, v.poll_tier, v.last_polled_at, m.likes
from m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id
order by m.likes desc limit 5;
