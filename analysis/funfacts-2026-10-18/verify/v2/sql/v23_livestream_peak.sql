create temp table pk as select h.video_id, arg_max(h.idx, h.score) pidx from heatmap_markers h group by 1;
create temp table p as select v.channel_id, case when v.was_livestream and v.duration_s>=3600 then 'stream>=1h' when v.was_livestream then 'flag<1h' else 'upload' end k, (pidx+0.5)/100 pos, pidx, v.published_at from pk join videos v on v.id=pk.video_id where not v.is_short;
select k, count(*), median(pos), avg((pidx<2)::int) first2 from p group by 1;
select c.title, k, count(*) n, median(pos), min(published_at)::date, max(published_at)::date from p join channels c on c.id=p.channel_id where c.title in ('WeLoveTech','haus:automation','Daniel Klozbücher / IT-ION GmbH') group by 1,2 order by 1,2;
-- within-channel: channels with >=5 real streams and >=10 uploads
select c.title, count(*) filter (where k='stream>=1h') ns, median(pos) filter (where k='stream>=1h') ms, count(*) filter (where k='upload') nu, median(pos) filter (where k='upload') mu from p join channels c on c.id=p.channel_id group by 1 having count(*) filter (where k='stream>=1h')>=5 and count(*) filter (where k='upload')>=10;
