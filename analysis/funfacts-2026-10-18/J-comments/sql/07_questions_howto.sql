-- Question share (comments containing '?') and how-to question matches per 100 comments, channels with >= 1000 comments.
with c as (select ch.title, (a.data->>'$.totalComments')::int total,
  (a.data->>'$.questionRate')::double question_pct, (a.data->>'$.intentsRatePer100.howToQuestion')::double howto_per100
  from analysis_comments_channel a join channels ch on ch.id=a.channel_id where (a.data->>'$.totalComments')::int >= 1000)
select title, total, round(question_pct,1) question_pct, round(howto_per100,1) howto_per100,
  round((select median(howto_per100) from c),2) median_howto,
  round(howto_per100/(select median(howto_per100) from c),1) x_median,
  rank() over (order by question_pct desc) question_rank
from c order by howto_per100 desc;
