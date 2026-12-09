-- J004: creator replies vs top-level viewer comments per channel
select c.title, (a.data->>'$.totalComments')::INT total, (a.data->>'$.creatorReplies')::INT creator, (a.data->>'$.fetchedReplies')::INT fetched_replies,
  (a.data->>'$.totalComments')::INT - (a.data->>'$.fetchedReplies')::INT top_level,
  round(100.0*(a.data->>'$.creatorReplies')::INT / nullif((a.data->>'$.totalComments')::INT - (a.data->>'$.fetchedReplies')::INT,0),1) per100,
  (a.data->>'$.videosWithComments')::INT vwc, a.generated_at
from analysis_comments_channel a join channels c on c.id=a.channel_id order by per100 desc nulls last;
select sum((data->>'$.totalComments')::INT) from analysis_comments_channel;
-- cross-check from comment_counts (total_fetched) per channel
select c.title, sum(cc.total_fetched) fetched, count(*) n from comment_counts cc join videos v on v.id=cc.video_id join channels c on c.id=v.channel_id where c.title in ('WeLoveTech','c''t 3003') group by 1;
