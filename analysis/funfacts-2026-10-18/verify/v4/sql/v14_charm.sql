-- L056: most credited track, T-Flow coverage
select title, artist, count(*) credits, count(distinct video_id) vids from music_tracks where artist<>'' group by 1,2 order by 3 desc limit 5;
select count(distinct video_id) credited_videos from music_tracks where artist<>'';
select count(distinct video_id) all_credited_incl_empty from music_tracks;
select c.title, count(*) from music_tracks m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id where m.title='Charm' group by 1;
-- T-Flow: video_music coverage (captured rows) by short/long
select v.is_short, count(*) covered, count(*) filter (where exists (select 1 from music_tracks m where m.video_id=v.id and m.title='Charm')) charm,
  min(v.published_at), max(v.published_at), count(*) filter (where json_array_length(vm.tracks)>0) any_track
from video_music vm join videos v on v.id=vm.video_id join channels c on c.id=v.channel_id where c.title='T-Flow Smart Home' group by 1;
-- T-Flow long-form videos since 2026-04-26 without coverage
select count(*) total_long_since, count(vm.video_id) covered from videos v join channels c on c.id=v.channel_id left join video_music vm on vm.video_id=v.id where c.title='T-Flow Smart Home' and not v.is_short and v.published_at>='2026-04-26';
;
select count(*), count(*) filter (where json_array_length(tracks)=0) empty_rows from video_music;
-- T-Flow long-form since 2026-04-26: polled after 2026-06-25 (music credit capture era) vs Charm
select v.is_short, count(*) n, count(*) filter (where v.last_polled_at>='2026-06-25') polled_after, count(*) filter (where exists (select 1 from music_tracks m where m.video_id=v.id and m.title='Charm')) charm
from videos v join channels c on c.id=v.channel_id where c.title='T-Flow Smart Home' and v.published_at>='2026-04-26' group by 1;
select v.id, v.published_at, v.poll_tier, v.last_polled_at, v.title from videos v join channels c on c.id=v.channel_id where c.title='T-Flow Smart Home' and not v.is_short and v.published_at>='2026-04-26' and not exists (select 1 from music_tracks m where m.video_id=v.id) order by 2;
select min(captured_at), max(captured_at) from video_music;
