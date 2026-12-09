-- Share of collected comments written by the channel's own creator
-- (analysis_comments_channel.creatorReplies counts comments with author_is_creator, see packages/analysis/src/comments.ts).
select c.title, (a.data->>'$.creatorReplies')::INT creator_comments, (a.data->>'$.totalComments')::INT total_comments,
       round((a.data->>'$.creatorReplies')::DOUBLE / (a.data->>'$.totalComments')::DOUBLE, 3) AS creator_share,
       round(sum((a.data->>'$.creatorReplies')::DOUBLE) over () / sum((a.data->>'$.totalComments')::DOUBLE) over (), 3) corpus_share,
       sum((a.data->>'$.creatorReplies')::INT) over () corpus_creator, sum((a.data->>'$.totalComments')::INT) over () corpus_total
from analysis_comments_channel a join channels c on c.id=a.channel_id
order by creator_share desc nulls last;
