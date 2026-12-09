-- C027: thumbnail A/B tests per channel, long-form since 2026-05-25
select custom_slot, count(*) from thumbnails group by 1 order by 1;
create temp table t as
select v.id, v.channel_id, count(distinct th.custom_slot) nslots, count(distinct th.id) nthumbs, count(distinct th.phash) nph,
  max(th.custom_slot) maxslot
from videos v left join thumbnails th on th.video_id=v.id
where not v.is_short and v.published_at >= '2026-05-25' group by 1,2;
select c.title, count(*) n, sum((nslots>=2)::int) slots2, sum((maxslot>=2)::int) maxslot2, sum((nph>=2)::int) phash2 from t join channels c on c.id=t.channel_id
group by 1 having count(*)>=8 order by sum((nslots>=2)::int)/count(*) desc;
;
select c.title, count(distinct v.id) n, count(distinct v.id) filter (where th.custom_slot is not null) anyslot
from videos v join channels c on c.id=v.channel_id left join thumbnails th on th.video_id=v.id
where not v.is_short and v.published_at >= '2026-05-25' and c.title in ('WeLoveTech','CTech&Media','simon42','pixeledi Tech Hub','Smartzeug') group by 1;
-- are video_variants custom_slot consistent?
select c.title, count(distinct vv.video_id) from video_variants vv join videos v on v.id=vv.video_id join channels c on c.id=v.channel_id where vv.custom_slot is not null and not v.is_short and v.published_at>='2026-05-25' and c.title in ('Tipps, Tests & News','SmarthomeAssistent','T-Flow Smart Home','WeLoveTech') group by 1;
