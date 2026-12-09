-- latest subscribers per channel
with l as (select channel_id, arg_max(subscribers, observed_at) subs, max(observed_at) last_at from channel_stats group by 1)
select l.*, c.title from l join channels c on c.id=l.channel_id order by subs desc limit 3
;
with l as (select channel_id, arg_max(subscribers, observed_at) subs, max(observed_at) last_at from channel_stats group by 1)
select l.*, c.title from l join channels c on c.id=l.channel_id order by subs limit 3
;
-- daily max, gain from 2026-06-20 (or the channel's first full day if later) to export day
with d as (select channel_id, observed_at::date dd, max(subscribers) s from channel_stats where subscribers is not null and subscribers>0 group by 1,2),
st as (select channel_id, arg_min(s, dd) s0, min(dd) d0 from d where dd >= date '2026-06-20' group by 1),
en as (select channel_id, arg_max(s, dd) s1, max(dd) d1 from d group by 1)
select c.title, st.channel_id, d0, s0, d1, s1, s1-s0 gain, round(100.0*(s1-s0)/s0,1) pct from st join en using(channel_id) join channels c on c.id=st.channel_id order by gain desc limit 3
;
with d as (select channel_id, observed_at::date dd, max(subscribers) s from channel_stats where subscribers is not null and subscribers>0 group by 1,2),
st as (select channel_id, arg_min(s, dd) s0, min(dd) d0 from d where dd >= date '2026-06-20' group by 1),
en as (select channel_id, arg_max(s, dd) s1, max(dd) d1 from d group by 1)
select c.title, st.channel_id, d0, s0, d1, s1, s1-s0 gain, round(100.0*(s1-s0)/s0,1) pct from st join en using(channel_id) join channels c on c.id=st.channel_id order by pct desc limit 4
;
-- FERNBEDIENT start of series
select observed_at, subscribers from channel_stats where channel_id='UCXHn09U_ix_Lk4URSoAiDig' order by observed_at limit 5
;
-- overtake: daily max for TTN vs SuZ
with d as (select channel_id, observed_at::date dd, max(subscribers) s from channel_stats where channel_id in ('UC-5KmnMSdcO0w1ignxi4Ofw','UCM1jNA8DM90LE4ywxBe8RmA') group by 1,2)
select dd, max(s) filter (where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw') ttn, max(s) filter (where channel_id='UCM1jNA8DM90LE4ywxBe8RmA') suz from d where dd between '2026-09-20' and '2026-10-06' or dd in ('2026-06-20','2026-10-18') group by 1 order by 1
;
-- last day SuZ >= TTN
with d as (select channel_id, observed_at::date dd, max(subscribers) s from channel_stats where channel_id in ('UC-5KmnMSdcO0w1ignxi4Ofw','UCM1jNA8DM90LE4ywxBe8RmA') group by 1,2),
p as (select dd, max(s) filter (where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw') ttn, max(s) filter (where channel_id='UCM1jNA8DM90LE4ywxBe8RmA') suz from d group by 1)
select max(dd) last_suz_ahead_or_tied, min(dd) filter (where ttn>suz) first_ttn_ahead from p where suz>=ttn or ttn>suz
;
with d as (select channel_id, observed_at::date dd, max(subscribers) s from channel_stats where channel_id in ('UC-5KmnMSdcO0w1ignxi4Ofw','UCM1jNA8DM90LE4ywxBe8RmA') group by 1,2),
p as (select dd, max(s) filter (where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw') ttn, max(s) filter (where channel_id='UCM1jNA8DM90LE4ywxBe8RmA') suz from d group by 1)
select max(dd) last_day_suz_not_behind from p where suz>=ttn
;
-- start-day spread on 2026-06-20 for the two gain leaders
select c.title, min(subscribers) mn, max(subscribers) mx, arg_min(subscribers, observed_at) first_reading, count(*) n from channel_stats s join channels c on c.id=s.channel_id
where channel_id in ('UC-5KmnMSdcO0w1ignxi4Ofw','UC66phreQvczj6k74rwLCqLQ') and observed_at::date = date '2026-06-20' group by 1
;
-- min over the window from 06-20 (any glitch?)
select c.title, min(subscribers), max(subscribers) from channel_stats s join channels c on c.id=s.channel_id where channel_id in ('UC-5KmnMSdcO0w1ignxi4Ofw','UC66phreQvczj6k74rwLCqLQ') and observed_at >= '2026-06-20' group by 1
;
select observed_at::date d, min(subscribers), max(subscribers) from channel_stats where channel_id='UC66phreQvczj6k74rwLCqLQ' and observed_at between '2026-06-18' and '2026-06-23' group by 1 order by 1
