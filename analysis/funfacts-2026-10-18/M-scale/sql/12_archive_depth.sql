-- Videos published before vs. during the observation window, and the oldest video.
select count(*) filter (where published_at <  (select min(observed_at) from channel_stats)) as archive,
       count(*) filter (where published_at >= (select min(observed_at) from channel_stats)) as in_window,
       round(count(*) filter (where published_at < (select min(observed_at) from channel_stats)) / count(*), 3) as share_archive
from videos;
select v.id, c.title as channel, v.title, v.published_at,
       round(epoch(timestamp '2026-10-18 22:08:04' - v.published_at)/86400/365.25, 1) as years_before_export
from videos v join channels c on c.id = v.channel_id order by v.published_at limit 3;
