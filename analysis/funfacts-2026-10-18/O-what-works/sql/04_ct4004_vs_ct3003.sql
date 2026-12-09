-- Candidate 04: inside the channel c't 3003, the long c't 4004 episodes vs the
-- regular videos. Views at 72 h = last stats row at or before published_at + 72 h,
-- at least 60 h after publication, views > 0. Long-form, not Shorts; Streams-tab
-- videos over 1 h dropped (none of c't's are). Split at 2026-08-24.
with v as (
  select v.id, v.title, v.published_at, v.duration_s,
         case when v.title like '%c''t 4004%' then 'c''t 4004' else 'regular' end as fmt,
         case when v.published_at >= timestamp '2026-08-24' then 'post' else 'pre' end as side
  from videos v join channels c on c.id = v.channel_id
  where c.title = 'c''t 3003' and not coalesce(v.is_short, false)
    and (not coalesce(v.was_livestream, false) or v.duration_s < 3600)
    and v.published_at >= timestamp '2026-05-25' and v.published_at + interval 72 hour <= timestamp '2026-10-18 22:08'
), s as (
  select v.*, st.views, st.likes,
         row_number() over (partition by v.id order by st.observed_at desc) rn
  from v join video_stats st on st.video_id = v.id
  where st.observed_at <= v.published_at + interval 72 hour
    and st.observed_at >= v.published_at + interval 60 hour and st.views > 0
), x as (
  select *, percent_rank() over (partition by side order by views) as pct from s where rn = 1
)
select side, fmt, count(*) n, median(views)::BIGINT median_views72, min(views) min_v, max(views) max_v,
       round(median(duration_s)/60.0, 1) median_minutes,
       round(median(likes::DOUBLE / views) * 100, 2) median_likes_per_100_views,
       mode(dayofweek(published_at)) typical_dow_0sun
from x group by all order by side, fmt;
