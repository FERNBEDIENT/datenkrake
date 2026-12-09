-- Longest-lived alternative title: a non-canonical video_titles row, from first to last time we saw it,
-- A non-canonical title is either an A/B alternative or an older title the creator replaced.
select 'non-canonical title' kind, t.video_id, c.title channel, t.title, t.first_seen_at, t.last_seen_at,
   round((epoch(t.last_seen_at) - epoch(t.first_seen_at))/86400.0, 1) as days, t.observation_n
 from video_titles t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id
 where not t.is_canonical order by days desc limit 5;
