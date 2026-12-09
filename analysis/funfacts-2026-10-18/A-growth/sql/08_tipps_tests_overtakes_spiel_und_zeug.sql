-- Tipps, Tests & News vs Spiel und Zeug: displayed subscribers per day, the exact first poll at
-- which TT&N showed more, TT&N's share of all subscriber gains in the window, and rank at start/end.
with s as (select cs.channel_id, c.title, cs.observed_at, cs.subscribers from channel_stats cs
           join channels c on c.id = cs.channel_id where subscribers is not null and observed_at >= timestamp '2026-06-19'),
tt as (select observed_at, subscribers from s where title = 'Tipps, Tests & News'),
sz as (select observed_at, subscribers from s where title = 'Spiel und Zeug'),
j as (select tt.observed_at, tt.subscribers tt_subs, sz.subscribers sz_subs
      from tt asof join sz on sz.observed_at <= tt.observed_at),
gain as (select channel_id, arg_max(subscribers, observed_at) - arg_min(subscribers, observed_at) g from s group by 1)
select 'first poll with TT&N ahead' what, min(observed_at)::varchar val from j where tt_subs > sz_subs
union all select 'last poll with TT&N not ahead', max(observed_at)::varchar from j where tt_subs <= sz_subs
union all select 'TT&N gain since 2026-06-19', (select g from gain join channels c on c.id = gain.channel_id where c.title = 'Tipps, Tests & News')::varchar
union all select 'all 47 channels gain since 2026-06-19', (select sum(g) from gain)::varchar
union all select 'TT&N share of all gains %', round(100.0 * (select g from gain join channels c on c.id = gain.channel_id where c.title = 'Tipps, Tests & News') / (select sum(g) from gain), 1)::varchar
union all select 'days 06-19..10-18', (date '2026-10-18' - date '2026-06-19')::varchar;
