-- Channel overtakes in subscribers: pairs whose daily order (max displayed subscribers per day)
-- flipped between the first common day on/after 2026-06-19 and the last day, with the d_day
-- of the last flip.
with d as (select channel_id, observed_at::date d_day, max(subscribers) subs from channel_stats
           where subscribers is not null and observed_at >= timestamp '2026-06-19' group by all),
p as (select a.channel_id a_id, b.channel_id b_id, a.d_day, a.subs a_subs, b.subs b_subs
      from d a join d b on a.d_day = b.d_day and a.channel_id <> b.channel_id),
fl as (select a_id, b_id, arg_min(a_subs - b_subs, d_day) first_diff, arg_max(a_subs - b_subs, d_day) last_diff,
              max(d_day) filter (where a_subs <= b_subs) last_day_behind
       from p group by 1, 2)
select ca.title overtaker, cb.title overtaken, first_diff, last_diff, last_day_behind + 1 as first_day_ahead_for_good
from fl join channels ca on ca.id = a_id join channels cb on cb.id = b_id
where first_diff < 0 and last_diff > 0
order by first_day_ahead_for_good;
