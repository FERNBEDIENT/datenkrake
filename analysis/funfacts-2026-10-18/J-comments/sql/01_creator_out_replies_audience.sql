-- Creator replies vs top-level comments per channel (of the comments we collected).
-- totalComments counts top-level comments AND fetched replies, top-level = totalComments - fetchedReplies.
select ch.title,
  (a.data->>'$.totalComments')::int total,
  (a.data->>'$.fetchedReplies')::int replies,
  (a.data->>'$.creatorReplies')::int creator_replies,
  total - replies as top_level,
  round(100.0*creator_replies/top_level,1) creator_replies_per_100_top_level,
  round(100.0*creator_replies/total,1) creator_share_of_all_pct,
  round(100.0*creator_replies/replies,1) creator_share_of_replies_pct
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
where (a.data->>'$.totalComments')::int >= 1000
order by creator_replies_per_100_top_level desc;
