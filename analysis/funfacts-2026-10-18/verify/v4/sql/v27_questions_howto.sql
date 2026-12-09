-- J108: question share and how-to rate per channel (channels with >= 1000 collected comments)
with a as (select c.title ch, (a.data->>'$.totalComments')::INT tot, (a.data->>'$.questionRate')::DOUBLE qr, (a.data->>'$.intentsRatePer100.howToQuestion')::DOUBLE howto,
  (a.data->>'$.creatorReplies')::INT cr, (a.data->>'$.fetchedReplies')::INT fr from analysis_comments_channel a join channels c on c.id=a.channel_id)
select ch, tot, round(100*qr,1) q_pct, howto, round(100.0*cr/(tot-fr),1) creator_per100, round(100*qr*tot/(tot-cr),1) q_pct_excl_creator_upper from a where tot>=1000 order by qr desc limit 8;
with a as (select (a.data->>'$.totalComments')::INT tot, (a.data->>'$.intentsRatePer100.howToQuestion')::DOUBLE howto, (a.data->>'$.questionRate')::DOUBLE qr from analysis_comments_channel a)
select count(*), median(howto), max(howto), median(qr) from a where tot>=1000;
;
-- adjusted to viewer comments only (assumes creator replies carry no how-to question): rate * total / (total - creator)
with a as (select c.title ch, (a.data->>'$.totalComments')::INT tot, (a.data->>'$.creatorReplies')::INT cr, (a.data->>'$.intentsRatePer100.howToQuestion')::DOUBLE howto, (a.data->>'$.questionRate')::DOUBLE qr
  from analysis_comments_channel a join channels c on c.id=a.channel_id where (a.data->>'$.totalComments')::INT>=1000),
b as (select ch, howto*tot/(tot-cr) howto_v, qr*tot/(tot-cr) qr_v from a)
select (select round(median(howto_v),2) from b) med_howto_viewer, (select round(howto_v,2) from b where ch like 'Daniel%') itio_howto_viewer,
 (select count(*) from b where howto_v > (select howto_v from b where ch like 'Daniel%')) channels_above_itio,
 (select round(qr_v,1) from b where ch like 'Daniel%') itio_q_viewer, (select count(*) from b where qr_v > (select qr_v from b where ch like 'Daniel%')) channels_above_q;
