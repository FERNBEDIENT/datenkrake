select count(*) n_hotwarm, count(*) filter (where last_polled_at < '2026-10-17 22:08') silent from videos where poll_tier in ('hot','warm');
select v.id, c.title, v.title, v.published_at, v.last_polled_at, v.poll_tier, (select count(*) from video_stats s where s.video_id=v.id) polls from videos v join channels c on c.id=v.channel_id where v.poll_tier in ('hot','warm') and v.last_polled_at < '2026-10-17 22:08' order by v.last_polled_at;
-- other channels' videos polled after 06-13 08:20 at similar time (collector alive?)
select count(*) from video_stats where observed_at between '2026-06-13 08:30' and '2026-06-13 12:00';
-- smartzeug other videos still polled
select max(last_polled_at) from videos where channel_id='UC9GhECy9pXpEnzedm_w07wA';
