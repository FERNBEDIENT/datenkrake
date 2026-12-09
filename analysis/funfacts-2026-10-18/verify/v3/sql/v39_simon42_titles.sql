-- B175: titles of x9T9Ap491KQ
select title, is_canonical, first_seen_at, last_seen_at, observation_n, round(epoch(last_seen_at-first_seen_at)/86400,1) d from video_titles where video_id='x9T9Ap491KQ' order by first_seen_at;
select v.title, v.published_at, c.title from videos v join channels c on c.id=v.channel_id where v.id='x9T9Ap491KQ';
select t.title, count(*) nvar, min(vv.first_seen_at), max(vv.last_seen_at), sum(vv.observation_n) obs from video_variants vv join video_titles t on t.id=vv.title_id where vv.video_id='x9T9Ap491KQ' group by 1 order by 3;
-- longest simultaneous overlap of >=3 titles anywhere: compute per video the overlap window of the three longest-lived titles
with t as (select video_id, first_seen_at f, last_seen_at l from video_titles),
p as (select a.video_id, greatest(a.f,b.f,c.f) s, least(a.l,b.l,c.l) e from t a join t b on a.video_id=b.video_id and a.f<b.f join t c on c.video_id=a.video_id and b.f<c.f)
select video_id, round(max(epoch(e-s))/86400,1) overlap_days from p where e>s group by 1 order by 2 desc limit 5;
