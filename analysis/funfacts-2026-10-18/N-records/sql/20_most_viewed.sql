-- Most viewed video overall and most viewed video published inside the collection window
-- (published_at >= 2026-05-25). Uses the max views ever observed per video (guards against zero/missing rows);
-- Overall, long-form only, and published inside the window.
-- last_polled_at shows how fresh it is (cold tier stopped 2026-06-30).
with m as (select video_id, max(views) as views, max(observed_at) last_obs from video_stats group by 1)
(select 'overall' kind, m.video_id, c.title channel, v.title, v.published_at, v.poll_tier, v.last_polled_at, m.views
 from m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id order by m.views desc limit 5)
union all
(select 'long-form (not is_short)', m.video_id, c.title, v.title, v.published_at, v.poll_tier, v.last_polled_at, m.views
 from m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id where not v.is_short order by m.views desc limit 3)
union all
(select 'published in window', m.video_id, c.title, v.title, v.published_at, v.poll_tier, v.last_polled_at, m.views
 from m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id
 where v.published_at >= timestamp '2026-05-25' order by m.views desc limit 5)
union all
(select 'long-form published in window', m.video_id, c.title, v.title, v.published_at, v.poll_tier, v.last_polled_at, m.views
 from m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id
 where v.published_at >= timestamp '2026-05-25' and not v.is_short order by m.views desc limit 3);
