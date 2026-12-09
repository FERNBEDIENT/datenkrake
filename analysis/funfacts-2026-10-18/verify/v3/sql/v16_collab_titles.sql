-- B071: forum announcement 2024-12-15
select v.id, c.title ch, v.published_at, v.title from videos v join channels c on c.id=v.channel_id where v.published_at::date = '2024-12-15' and (v.title ilike '%forum%' or v.title ilike '%11 %') order by 3;
select vt.video_id, vt.title, vt.first_seen_at, vt.observation_n from video_titles vt where video_id in ('pjhGfJZDKkA','SDFzbZRtE0w','5gVrhBsHcX8','1hBYIShBWi8');
-- any other channel with Mehr SmartHome geht nicht
select v.id, c.title, v.published_at, v.title from videos v join channels c on c.id=v.channel_id where v.title ilike '%Mehr SmartHome geht nicht%' or v.title ilike '%11 Profis%' or v.title ilike '%11 Experten%';
