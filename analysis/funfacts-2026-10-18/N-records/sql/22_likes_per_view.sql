-- Highest likes per view, latest poll that has likes, min 10 000 views at that poll.
-- Split by the 24 Aug 2026 view-count change: the ratio is taken at one poll, so both sides are shown.
with l as (
  select video_id, observed_at, views, likes from video_stats
  where likes is not null and views >= 10000
    -- y1dYJzBBvyA excluded: likes stuck at ~10 875 on 2026-07-29 while views rose from 1 050 to 13 471,
    -- then likes NULL for good; a broken like field, not a ratio
    and video_id <> 'y1dYJzBBvyA'
  qualify row_number() over (partition by video_id order by observed_at desc) = 1)
select l.video_id, c.title channel, v.title, v.is_short, v.published_at, l.observed_at, l.views, l.likes,
  round(100.0 * l.likes / l.views, 2) likes_pct,
  count(*) over () n_videos
from l join videos v on v.id=l.video_id join channels c on c.id=v.channel_id
order by l.likes::double / l.views desc limit 8;
