-- video_stats + channel_stats rows over the observation time (first channel_stats row to export).
with o as (select epoch(timestamp '2026-10-18 22:08:04.707739' - min(observed_at)) as obs_s,
                  min(observed_at) as start_at from channel_stats),
n as (select (select count(*) from video_stats) as vs, (select count(*) from channel_stats) as cs)
select start_at, round(obs_s/86400.0, 2) as days, vs as video_stats_rows, cs as channel_stats_rows,
       round(obs_s / (vs + cs), 2) as seconds_per_row,
       round((vs + cs) / (obs_s/86400.0)) as rows_per_day
from o, n;
