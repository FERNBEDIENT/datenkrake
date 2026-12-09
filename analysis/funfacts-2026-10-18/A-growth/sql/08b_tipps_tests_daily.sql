-- Daily max displayed subscribers, TT&N and Spiel und Zeug (for the chart).
select cs.observed_at::date as d_day, c.title, max(cs.subscribers) subs
from channel_stats cs join channels c on c.id = cs.channel_id
where c.title in ('Tipps, Tests & News', 'Spiel und Zeug', 'simon42', 'c''t 3003', 'WeLoveTech') and cs.subscribers is not null
  and cs.observed_at >= timestamp '2026-06-08'
group by all order by 2, 1;
