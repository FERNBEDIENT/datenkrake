-- Biggest views-per-hour rate between two consecutive polls of one video.
-- Rules: both views > 0; interval >= 4 min (drops duplicate polls milliseconds apart) and <= 2 h; neither poll inside the ramp-up
-- (before 2026-06-08) and the interval does not touch the blackout 2026-08-07 00:00 .. 2026-08-15 14:00.
-- Guards against single-row glitches (a poll that dips, e.g. HNdo6-bDtSc 2026-06-30 16:52 = 4 508 between 9 135 and 11 767):
-- the poll before must not be lower than the one before it, and the poll after must not fall back.
with s as (
  select video_id, observed_at, views,
    lag(observed_at) over w prev_at, lag(views) over w prev_views, lag(views, 2) over w prevprev_views,
    lead(views) over w next_views
  from video_stats
  window w as (partition by video_id order by observed_at)),
j as (
  select *, (epoch_ms(observed_at) - epoch_ms(prev_at))/1000.0/3600.0 as h,
    (views - prev_views) / ((epoch_ms(observed_at) - epoch_ms(prev_at))/1000.0/3600.0) as vph
  from s
  where prev_views > 0 and views > 0 and prev_at >= timestamp '2026-06-08'
    and observed_at >= prev_at + interval 4 minute and observed_at <= prev_at + interval 2 hour
    and not (prev_at < timestamp '2026-08-15 14:00' and observed_at > timestamp '2026-08-07 00:00')
    and (next_views is null or next_views >= views)
    and (prevprev_views is null or prev_views >= prevprev_views))
select j.video_id, c.title channel, v.title, v.published_at, j.prev_at, j.observed_at,
  round(j.h*60,1) as minutes, j.prev_views, j.views, j.views - j.prev_views gain, round(j.vph) views_per_hour
from j join videos v on v.id=j.video_id join channels c on c.id=v.channel_id
order by vph desc limit 10;
