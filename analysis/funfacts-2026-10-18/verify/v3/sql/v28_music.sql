-- L119 / L163: music credits among covered videos (polled since first video_music capture)
select min(captured_at) from video_music;
create temp table mus as select distinct video_id from music_tracks where coalesce(artist,'')<>'' and not regexp_matches(artist,'^[0-9]{4}$');
create temp table cov as select v.*, (m.video_id is not null) has from videos v left join mus m on m.video_id=v.id where v.last_polled_at >= (select min(captured_at) from video_music);
select is_short, count(*), sum(has::int), round(100*avg(has::int),1) from cov group by 1;
select c.title, is_short, count(*) n, sum(has::int) m from cov join channels c on c.id=cov.channel_id group by 1,2 having sum(has::int)>0 order by m desc limit 12;
-- within-channel: channels with >=20 shorts and >=20 long covered
select c.title, count(*) filter (where is_short) ns, sum(has::int) filter (where is_short) ms, count(*) filter (where not is_short) nl, sum(has::int) filter (where not is_short) ml
from cov join channels c on c.id=cov.channel_id group by 1 having count(*) filter (where is_short)>=20 and count(*) filter (where not is_short)>=20 order by 1;
-- L163
select c.title, count(*) n, count(*) filter (where is_short) s, sum(has::int) m from cov join channels c on c.id=cov.channel_id where c.title in ('pixeledi Tech Hub','Tipps, Tests & News','haus:automation') group by 1;
select c.title, count(*) n, sum(has::int) m from cov join channels c on c.id=cov.channel_id group by 1 having sum(has::int)=0 order by n desc limit 5;
