-- When did Tipps, Tests & News pass Spiel und Zeug as the channel with the most subscribers?
-- Daily max subscribers per channel; first day TT&N is strictly ahead and stays ahead after that.
with d as (
  select observed_at::date as obs_day, channel_id, max(subscribers) subs
  from channel_stats where channel_id in ('UC-5KmnMSdcO0w1ignxi4Ofw','UCM1jNA8DM90LE4ywxBe8RmA') and subscribers > 0
  group by all),
p as (pivot d on channel_id in ('UC-5KmnMSdcO0w1ignxi4Ofw' as ttn, 'UCM1jNA8DM90LE4ywxBe8RmA' as suz) using max(subs)),
f as (select *, ttn > suz as ahead,
        bool_and(ttn > suz) over (order by obs_day desc rows between unbounded preceding and current row) ahead_since
      from p where ttn is not null and suz is not null)
select min(obs_day) filter (where ahead_since) first_day_ahead_for_good,
  arg_min(ttn, obs_day) filter (where ahead_since) ttn_that_day, arg_min(suz, obs_day) filter (where ahead_since) suz_that_day,
  (select count(*) from channel_stats where subscribers is not null) n_rows
from f;
