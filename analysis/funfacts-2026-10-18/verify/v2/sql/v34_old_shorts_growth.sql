create temp table sh as select id, channel_id, published_at from videos where is_short and published_at < timestamp '2026-09-15' - interval 90 day;
create temp table a as select video_id, max(views) v from video_stats where video_id in (select id from sh) and observed_at >= '2026-09-14' and observed_at < '2026-09-16' and views>0 group by 1;
create temp table b as select video_id, max(views) v from video_stats where video_id in (select id from sh) and observed_at >= '2026-10-14' and observed_at < '2026-10-16' and views>0 group by 1;
create temp table g as select a.video_id, a.v v0, b.v v1, pow(b.v*1.0/a.v, 7.0/30)-1 wk from a join b using(video_id);
select count(*) n, sum((wk>0.01)::int) gt1, round(100*avg((wk>0.01)::int),1) pct, median(wk)*100 med_pct from g;
select (select count(*) from sh) all_old_shorts;
select c.title, count(*) n, sum((wk>0.01)::int) gt1 from g join videos v on v.id=g.video_id join channels c on c.id=v.channel_id group by 1 order by gt1 desc limit 6;
-- within-channel median share
select median(p) from (select v.channel_id, avg((wk>0.01)::int) p from g join videos v on v.id=g.video_id group by 1 having count(*)>=20);
select g.*, v.title, v.published_at from g join videos v on v.id=g.video_id where video_id='4zWrb53-h9w';
select g.video_id, v0, v1, round(wk*100,1), v.title from g join videos v on v.id=g.video_id where v0>=10000 order by wk desc limit 3;
