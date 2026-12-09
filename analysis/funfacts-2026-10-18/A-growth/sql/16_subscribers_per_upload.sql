-- New subscribers per upload, 2026-06-19 .. export (all channels tracked from 06-19 at the latest).
-- Gain = last minus first displayed subscriber count since 2026-06-19 (display-rounded);
-- uploads = videos with published_at >= 2026-06-19 (Shorts included, livestreams included).
with s as (select channel_id, observed_at, subscribers from channel_stats
           where subscribers is not null and observed_at >= timestamp '2026-06-19'),
g as (select channel_id, arg_min(subscribers, observed_at) s0, arg_max(subscribers, observed_at) s1 from s group by 1),
u as (select channel_id, count(*) uploads, count(*) filter (where is_short) shorts
      from videos where published_at >= timestamp '2026-06-19' group by 1)
select c.title, g.s0, g.s1, g.s1 - g.s0 gain, u.uploads, u.shorts,
       round((g.s1 - g.s0)::double / u.uploads) subs_per_upload
from g join u using (channel_id) join channels c on c.id = g.channel_id
where u.uploads >= 10
order by subs_per_upload desc;
