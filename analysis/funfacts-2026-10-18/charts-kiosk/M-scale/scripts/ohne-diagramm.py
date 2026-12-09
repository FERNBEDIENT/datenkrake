"""Recomputation for the M-scale facts without a chart: M058 (corpus hours vs observation
time, kiosk channels), M125 (rows per second, collector, all 47 channels) and M166 (silent
hot/warm videos, kiosk channels). Run from the repo root."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, HIDDEN_SQL as H

c = db()
def q(s): print(c.execute(s).df().to_string(index=False)); print()
V = f"(select * from videos where channel_id not in {H})"
# M058
q(f"""with o as (select epoch(timestamp '2026-10-18 22:08:04.707739' - min(observed_at)) as obs_s, min(observed_at) as t0 from channel_stats)
select round(sum(duration_s)/3600.0, 1) as video_h, round(any_value(o.obs_s)/3600.0, 1) as observation_h,
       round(sum(duration_s)/any_value(o.obs_s), 3) as ratio, count(duration_s) as with_duration,
       any_value(o.t0) + to_seconds(sum(duration_s)) as binge_done_at
from {V} v, o""")
# M125 (collector, all channels)
q("""with o as (select epoch(timestamp '2026-10-18 22:08:04.707739' - min(observed_at)) as obs_s from channel_stats),
n as (select (select count(*) from video_stats) as vs, (select count(*) from channel_stats) as cs)
select round(obs_s/86400.0, 2) as days, vs + cs as rows_, round(obs_s/(vs + cs), 2) as seconds_per_row,
       round((vs + cs)/(obs_s/86400.0)) as rows_per_day from o, n""")
# M166
q(f"""select count(*) as silent_hot_warm, (select count(*) from {V} where poll_tier in ('hot','warm')) as hot_warm
from {V} where poll_tier in ('hot','warm') and last_polled_at < timestamp '2026-10-18 22:08:04' - interval 24 hour""")
q(f"""select v.id, ch.title, v.published_at, v.last_polled_at, (select count(*) from video_stats s where s.video_id = v.id) as polls
from {V} v join channels ch on ch.id = v.channel_id where v.id in ('_Qh0rw4C0Nk', 'wt7e0ZS3-H4')""")
