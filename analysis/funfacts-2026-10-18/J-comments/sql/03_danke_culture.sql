-- Gratitude matches per 100 collected comments, and its Spearman correlation with the creator-reply share.
with c as (
  select ch.title, (a.data->>'$.totalComments')::int total,
    (a.data->>'$.intentsRatePer100.gratitude')::double gratitude_per100,
    100.0*(a.data->>'$.creatorReplies')::int/(a.data->>'$.totalComments')::int creator_share_pct
  from analysis_comments_channel a join channels ch on ch.id=a.channel_id
  where (a.data->>'$.totalComments')::int >= 1000),
r as (select rank() over (order by gratitude_per100) r1, rank() over (order by creator_share_pct) r2 from c)
select title, total, round(gratitude_per100,1) gratitude_per100, round(creator_share_pct,1) creator_share_pct,
  rank() over (order by gratitude_per100 desc) rnk,
  (select round(corr(r1,r2),2) from r) spearman_gratitude_vs_creator_share,
  (select count(*) from c) n_channels
from c order by gratitude_per100 desc;
