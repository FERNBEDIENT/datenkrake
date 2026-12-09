-- A064 check: first 30 h of one WeLoveTech video
with v as (select v.id, v.published_at p from videos v join channels c on c.id=v.channel_id where c.title='WeLoveTech' and not v.is_short and v.published_at between '2026-09-01' and '2026-09-18' order by p limit 1)
select v.id, v.p, vs.observed_at, round(epoch(vs.observed_at-v.p)/3600,2) h, vs.views, vs.likes from v join video_stats vs on vs.video_id=v.id where vs.observed_at <= v.p + interval 30 hour order by 3;
