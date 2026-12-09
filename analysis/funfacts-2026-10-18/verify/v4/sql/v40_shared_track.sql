-- L164: tracks credited on more than one channel
with m as (select lower(trim(m.title)) t, lower(trim(m.artist)) a, v.channel_id, v.id, v.is_short, v.published_at from music_tracks m join videos v on v.id=m.video_id where m.artist<>'')
select t, a, count(distinct channel_id) nch, count(distinct id) nv, sum(is_short::INT) shorts, min(published_at)::DATE, max(published_at)::DATE from m group by 1,2 having count(distinct channel_id)>1 order by nch desc;
select count(*) distinct_tracks from (select distinct lower(trim(title)), lower(trim(artist)) from music_tracks where artist<>'');
-- same title with any artist across channels (remix / artist spelling)
select lower(trim(m.title)) t, count(distinct v.channel_id) nch, string_agg(distinct m.artist, ' / ') from music_tracks m join videos v on v.id=m.video_id where m.artist<>'' group by 1 having count(distinct v.channel_id)>1 order by 2 desc;
