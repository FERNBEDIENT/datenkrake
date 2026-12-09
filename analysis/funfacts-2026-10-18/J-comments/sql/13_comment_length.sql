-- Average comment length in words (avgLength = tokens per comment), weighted by commentCount, per channel.
-- analysis_comments_video is an older subset, channels with >= 1000 analysed comments.
select ch.title, count(*) videos, sum((a.data->>'$.commentCount')::int) n_comments,
  round(sum((a.data->>'$.avgLength')::double*(a.data->>'$.commentCount')::int)/sum((a.data->>'$.commentCount')::int),1) avg_words,
  min(a.generated_at) first_gen, max(a.generated_at) last_gen
from analysis_comments_video a join videos v on v.id=a.video_id join channels ch on ch.id=v.channel_id
group by 1 having sum((a.data->>'$.commentCount')::int) >= 1000 order by avg_words desc;
