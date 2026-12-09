-- Same population as 10_still_growing_after_90_days.sql: top growers with >= 10 000 views at start.
with s as (select video_id, observed_at, views from video_stats where views > 0),
a as (select video_id, arg_max(views, observed_at) v0, max(observed_at) t0 from s
      where observed_at between timestamp '2026-09-13' and timestamp '2026-09-15' group by 1),
b as (select video_id, arg_max(views, observed_at) v1, max(observed_at) t1 from s
      where observed_at between timestamp '2026-10-13' and timestamp '2026-10-15' group by 1),
g as (select v.id, c.title channel, v.title, v.is_short, v.published_at, a.v0, b.v1,
             round(100 * (pow(b.v1::double / a.v0, 7 * 86400 / epoch(b.t1 - a.t0)) - 1), 2) as weekly_pct
      from a join b using (video_id) join videos v on v.id = a.video_id join channels c on c.id = v.channel_id
      where v.published_at <= timestamp '2026-09-15' - interval 90 day and a.v0 >= 10000)
select * from g order by weekly_pct desc limit 15;
