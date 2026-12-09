-- Positive / negative share of collected comments per channel (lexicon sentiment per comment), channels with >= 1000 comments.
select ch.title, (a.data->>'$.totalComments')::int total,
  round((a.data->>'$.positivePct')::double,1) positive_pct, round((a.data->>'$.negativePct')::double,1) negative_pct,
  round((a.data->>'$.positivePct')::double/(a.data->>'$.negativePct')::double,1) pos_to_neg,
  round(100.0*(a.data->>'$.creatorReplies')::int/(a.data->>'$.totalComments')::int,1) creator_share_pct
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
where (a.data->>'$.totalComments')::int >= 1000
order by pos_to_neg desc;
