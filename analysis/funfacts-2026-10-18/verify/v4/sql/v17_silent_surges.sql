-- A068: late 7-day surges (>= 10k views, start >= 14 days after upload) and the likes in them.
-- Own version: daily max, likes NULL days dropped for the like count; check whether the surge
-- straddles 24 Aug and whether the like counter moved at all (stale likes).
create temp table s as select video_id, observed_at::date dd, max(views) v, max(likes) l, count(likes) nl, count(*) np
 from video_stats where views > 0 and observed_at >= '2026-06-08' group by all;
create temp table w as select a.video_id, a.dd d0, b.dd d1, a.v v0, b.v v1, a.l l0, b.l l1
 from s a join s b on a.video_id=b.video_id and b.dd=a.dd+7 where not (a.dd < date '2026-08-16' and b.dd > date '2026-08-06');
create temp table best as select * from (select w.*, row_number() over (partition by video_id order by v1-v0 desc) rn from w) where rn=1;
select b.video_id, c.title ch, left(v.title,60) t, v.published_at::date pub, b.d0, b.v1-b.v0 gained, b.l1-b.l0 likes_gained, round(1000.0*(b.l1-b.l0)/(b.v1-b.v0),2) lpk, round(1000.0*b.l0/b.v0,1) lpk_before, v.poll_tier
from best b join videos v on v.id=b.video_id join channels c on c.id=v.channel_id
where not v.is_short and b.d0 - v.published_at::date >= 14 and b.v1-b.v0 >= 10000 order by lpk;
-- for the silent ones: did likes change at all during the 7 days (distinct like values)?
with sil as (select b.* from best b join videos v on v.id=b.video_id where not v.is_short and b.d0 - v.published_at::date >= 14 and b.v1-b.v0 >= 10000 and 1000.0*(b.l1-b.l0)/(b.v1-b.v0) < 0.5)
select sil.video_id, count(distinct vs.likes) distinct_likes, count(vs.likes) like_rows, count(*) rows_, min(vs.likes), max(vs.likes), min(vs.views), max(vs.views)
from sil join video_stats vs on vs.video_id=sil.video_id and vs.observed_at::date between sil.d0 and sil.d1 group by 1;
