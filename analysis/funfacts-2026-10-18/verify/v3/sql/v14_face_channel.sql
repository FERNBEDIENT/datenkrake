-- O063: face status constant within channel? long-form, 2025-10-18 .. 2026-10-18
create temp table t as select v.channel_id, ((f.data->>'$.faces')::int>0)::int face from videos v join thumbnail_features f on f.video_id=v.id
 where not v.is_short and v.published_at >= '2025-10-18';
create temp table p as select c.title, count(*) n, avg(face) fs, greatest(avg(face),1-avg(face)) maj from t join channels c on c.id=t.channel_id group by 1 having count(*)>=20;
select count(*) nch, count(*) filter (where maj>=0.9) ge90, count(*) filter (where maj>=0.8) ge80 from p;
select title, n, round(fs,2) face_share from p order by fs;
-- variance decomposition: share of face variance explained by channel (eta^2)
select round(1 - sum(n*fs*(1-fs)) / (sum(n) * (sum(n*fs)/sum(n))*(1-sum(n*fs)/sum(n))),3) eta2 from p;
