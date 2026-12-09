-- Share of collected comments (top-level and replies) carrying a creator heart.
select ch.title, (a.data->>'$.totalComments')::int total, (a.data->>'$.heartedCount')::int hearted,
  round(100.0*hearted/total,1) hearted_pct
from analysis_comments_channel a join channels ch on ch.id=a.channel_id
where (a.data->>'$.totalComments')::int >= 1000
order by hearted_pct desc;
