-- Biggest one-day view gain of a video that was already at least 14 days old.
-- Daily value = max views per UTC day (zero rows dropped); gain = day minus previous day,
-- only for consecutive calendar days, both outside the blackout (2026-08-07..2026-08-15)
-- and the ramp-up (before 2026-06-08). Likes gained on the same day shown next to it.
with s as (select video_id, observed_at::date d_day, max(views) v, max(likes) l
           from video_stats where views > 0 group by all),
g as (select video_id, d_day, v, l, v - lag(v) over w dv, l - lag(l) over w dl, d_day - lag(d_day) over w step
      from s window w as (partition by video_id order by d_day))
select g.video_id, c.title channel, v.title, v.is_short, v.published_at::date published, g.d_day,
       (g.d_day - v.published_at::date) age_days, g.dv views_gained, g.dl likes_gained, g.v views_end_of_day
from g join videos v on v.id = g.video_id join channels c on c.id = v.channel_id
where step = 1 and g.d_day >= date '2026-06-09' and g.d_day not between date '2026-08-07' and date '2026-08-16'
  and g.d_day - v.published_at::date >= 14
order by views_gained desc limit 15;
