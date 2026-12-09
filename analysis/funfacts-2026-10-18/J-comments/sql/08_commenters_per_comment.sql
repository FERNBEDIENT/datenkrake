-- Distinct commenters per 100 audience comments (creator replies removed from comments, the creator removed from commenters).
select ch.title, (a.data->>'$.totalComments')::int total, (a.data->>'$.creatorReplies')::int creator_replies,
  total-creator_replies audience_comments, (a.data->>'$.uniqueCommenters')::int uniq,
  round(100.0*(uniq-1)/audience_comments,1) commenters_per_100,
  round(audience_comments/(uniq-1),2) comments_per_commenter
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
where (a.data->>'$.totalComments')::int >= 1000
order by commenters_per_100 desc;
