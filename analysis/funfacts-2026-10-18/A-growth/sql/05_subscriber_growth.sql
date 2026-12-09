-- Subscriber growth per channel over the observation window.
-- First = first non-null subscribers on or after 2026-06-08 (end of ramp-up), last = latest row.
-- Counts are YouTube's display rounding (3 significant figures).
with s as (
  select channel_id, observed_at, subscribers from channel_stats
  where subscribers is not null and observed_at >= timestamp '2026-06-08'),
f as (select channel_id, arg_min(subscribers, observed_at) first_subs, min(observed_at) first_at,
             arg_max(subscribers, observed_at) last_subs, max(observed_at) last_at,
             min(subscribers) min_subs, max(subscribers) max_subs, count(*) n
      from s group by 1)
select c.title, f.first_at::date first_day, f.first_subs, f.last_subs, f.last_at::date last_day,
       f.last_subs - f.first_subs as abs_gain,
       round(100.0 * (f.last_subs - f.first_subs) / f.first_subs, 1) as pct_gain,
       f.min_subs, f.max_subs, f.n
from f join channels c on c.id = f.channel_id
order by pct_gain desc;
