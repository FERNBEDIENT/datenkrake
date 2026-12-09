-- Subscribers per channel: latest value, and the gain over a common window.
-- Start = first poll at or after 2026-06-20 00:00 (all channels are onboarded by then except
-- FERNBEDIENT, first poll 2026-06-28), end = latest poll. A common start avoids onboarding glitches
-- like simon42's single 136 000 row on 2026-05-25 20:06 followed by 195 000 three minutes later.
-- Subscriber counts are display-rounded by YouTube (3 significant figures).
with s as (select * from channel_stats where subscribers is not null and subscribers > 0),
f as (select channel_id,
        arg_min(subscribers, observed_at) filter (where observed_at >= timestamp '2026-06-20') start_subs,
        min(observed_at) filter (where observed_at >= timestamp '2026-06-20') start_at,
        arg_max(subscribers, observed_at) last_subs, max(observed_at) last_at,
        arg_max(video_count, observed_at) last_video_count
      from s group by 1)
select f.channel_id, c.title channel, start_at::date start_day, start_subs, last_subs,
  last_subs - start_subs gain, round(100.0*(last_subs - start_subs)/start_subs, 1) gain_pct, last_video_count
from f join channels c on c.id=f.channel_id
order by last_subs desc;
