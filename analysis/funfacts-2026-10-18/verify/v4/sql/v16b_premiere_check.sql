-- A064 check: do WeLoveTech (premiere-flagged) videos start counting at published_at? views at +1h, +6h, +24h, +120h vs 30d
with v as (select v.id, c.title ch, v.published_at p, v.was_livestream wl from videos v join channels c on c.id=v.channel_id where not v.is_short and v.published_at between '2026-06-08' and '2026-09-18' and c.title in ('WeLoveTech','Marc testet...','SmarthomeAssistent','Tipps, Tests & News')),
s as (select v.ch, v.id, v.wl, v.p, min(vs.observed_at) first_obs, min(vs.observed_at) filter (where vs.views>0) first_pos,
  max(vs.views) filter (where vs.observed_at <= v.p + interval 1 hour) v1, max(vs.views) filter (where vs.observed_at <= v.p + interval 24 hour) v24,
  max(vs.views) filter (where vs.observed_at <= v.p + interval 30 day) v30
  from v join video_stats vs on vs.video_id=v.id group by all)
select ch, count(*), sum(wl::INT) premieres, round(median(epoch(first_obs - p)/3600),2) first_obs_h, round(median(v1/v30),3) share1h, round(median(v24/v30),3) share24h from s group by 1;
