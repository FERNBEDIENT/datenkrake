-- Most credited songs on one video, and most credited artist (music_tracks)
(select 'video' kind, m.video_id id, c.title channel, v.title, count(*) n, null::varchar artist, null::bigint n_videos
 from music_tracks m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id
 group by all order by n desc limit 5)
union all
(select 'artist', null, null, null, count(*) n, artist, count(distinct video_id)
 from music_tracks where artist is not null and artist <> '' group by artist order by n desc limit 8);
