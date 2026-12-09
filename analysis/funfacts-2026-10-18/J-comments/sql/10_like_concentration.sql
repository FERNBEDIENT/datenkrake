-- paretoTopDecilePctOfLikes: share of comment likes held by the 10 % most-liked comments, per video.
-- Videos with >= 50 analysed comments. analysis_comments_video is an older subset (most rows generated in May/June 2026).
select count(*) n_videos, round(median((data->>'$.paretoTopDecilePctOfLikes')::double),1) median_pct,
  round(quantile_cont((data->>'$.paretoTopDecilePctOfLikes')::double,0.1),1) p10,
  round(quantile_cont((data->>'$.paretoTopDecilePctOfLikes')::double,0.9),1) p90,
  min(generated_at) first_gen, max(generated_at) last_gen,
  count(*) filter (where generated_at < '2026-07-01') generated_before_july,
  count(distinct v.channel_id) channels
from analysis_comments_video a join videos v on v.id=a.video_id where (data->>'$.commentCount')::int >= 50;

-- per channel (channels with >= 10 such videos)
select ch.title, count(*) n, round(median((a.data->>'$.paretoTopDecilePctOfLikes')::double),1) median_pct
from analysis_comments_video a join videos v on v.id=a.video_id join channels ch on ch.id=v.channel_id
where (a.data->>'$.commentCount')::int >= 50 group by 1 having count(*)>=10 order by 3;
