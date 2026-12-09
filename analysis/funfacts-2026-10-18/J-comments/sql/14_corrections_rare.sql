-- Pooled intent matches per 100 collected comments across all channels.
with t as (select sum((data->>'$.totalComments')::int) total,
  sum((data->>'$.intentsTotal.correction')::int) correction, sum((data->>'$.intentsTotal.gratitude')::int) gratitude,
  sum((data->>'$.intentsTotal.praise')::int) praise, sum((data->>'$.intentsTotal.disappointment')::int) disappointment
  from analysis_comments_channel)
select total, correction, round(100.0*correction/total,2) correction_per100, round(total/correction) comments_per_correction,
  round(100.0*gratitude/total,1) gratitude_per100, round(100.0*praise/total,1) praise_per100,
  round(100.0*disappointment/total,1) disappointment_per100, round(1.0*gratitude/correction) gratitude_per_correction from t;

select ch.title, round((a.data->>'$.intentsRatePer100.correction')::double,2) correction_per100
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
where (a.data->>'$.totalComments')::int>=1000 order by 2 desc limit 3;
