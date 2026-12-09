-- Round subscriber numbers crossed during the window (first displayed value >= milestone,
-- after the channel's first value on/after 2026-06-08 was below it). Display-rounded counts.
with s as (select channel_id, observed_at, subscribers from channel_stats
           where subscribers is not null and observed_at >= timestamp '2026-06-08'),
m(milestone) as (values (1000),(2500),(5000),(10000),(25000),(30000),(50000),(75000),(100000),(150000),(200000),(250000),(300000),(400000),(500000)),
f as (select channel_id, arg_min(subscribers, observed_at) first_subs from s group by 1),
x as (select s.channel_id, m.milestone, min(s.observed_at) crossed_at
      from s join m on s.subscribers >= m.milestone join f using (channel_id)
      where f.first_subs < m.milestone group by all)
select c.title, x.milestone, x.crossed_at, f.first_subs
from x join channels c on c.id = x.channel_id join f using (channel_id)
order by x.milestone desc, x.crossed_at;
