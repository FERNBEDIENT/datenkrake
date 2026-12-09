-- Longest gap between two consecutive uploads of one channel; plus current silence up to the export
with s as (select channel_id, id, title, published_at,
  lag(published_at) over (partition by channel_id order by published_at) prev_at,
  lag(id) over (partition by channel_id order by published_at) prev_id from videos)
(select 'gap' kind, s.channel_id, c.title channel, s.prev_id, s.id next_id, s.title next_title, s.prev_at, s.published_at,
  round(date_diff('hour', s.prev_at, s.published_at)/24.0,1) as days
 from s join channels c on c.id=s.channel_id where prev_at is not null order by days desc limit 5)
union all
(select 'current', v.channel_id, c.title, null, max(v.id order by v.published_at desc), null, max(v.published_at), timestamp '2026-10-18 22:08',
  round(date_diff('hour', max(v.published_at), timestamp '2026-10-18 22:08')/24.0,1)
 from videos v join channels c on c.id=v.channel_id group by v.channel_id, c.title order by 9 desc limit 3);
