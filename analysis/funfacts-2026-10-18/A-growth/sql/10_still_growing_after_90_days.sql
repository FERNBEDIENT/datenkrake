-- Videos at least 90 days old on 2026-09-15 that still grew more than 1 % per week
-- between 2026-09-15 and 2026-10-15 (both sides of the window after the 24 Aug change).
-- Start = last poll in [09-13, 09-15], end = last poll in [10-13, 10-15]; zero rows dropped.
-- Only videos polled at both ends count (cold tier is not, so it drops out).
with s as (select video_id, observed_at, views from video_stats where views > 0),
a as (select video_id, arg_max(views, observed_at) v0, max(observed_at) t0 from s
      where observed_at between timestamp '2026-09-13' and timestamp '2026-09-15' group by 1),
b as (select video_id, arg_max(views, observed_at) v1, max(observed_at) t1 from s
      where observed_at between timestamp '2026-10-13' and timestamp '2026-10-15' group by 1),
g as (select v.id, c.title channel, v.title, v.is_short, v.poll_tier, v.published_at, a.v0, b.v1,
             epoch(b.t1 - a.t0) / 86400 as span_days,
             pow(b.v1::double / a.v0, 7 * 86400 / epoch(b.t1 - a.t0)) - 1 as weekly
      from a join b using (video_id) join videos v on v.id = a.video_id join channels c on c.id = v.channel_id
      where v.published_at <= timestamp '2026-09-15' - interval 90 day and a.v0 >= 1000)
select is_short, count(*) n, count(*) filter (where weekly > 0.01) n_over_1pct,
       round(100.0 * count(*) filter (where weekly > 0.01) / count(*), 1) pct_over_1pct,
       round(100 * median(weekly), 2) median_weekly_pct
from g group by rollup (is_short) order by 1;
