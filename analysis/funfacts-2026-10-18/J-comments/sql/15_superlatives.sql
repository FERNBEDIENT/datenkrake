-- Video superlatives from the channel-level videosBy* lists (regex-match counts / comment counts over the stored comments).
with l as (
  select ch.title ct, 'praise' k, x.videoId vid, x.title, x.praiseCount v from analysis_comments_channel a join channels ch on ch.id=a.channel_id, unnest(from_json(a.data->'$.videosByPraise','[{"videoId":"VARCHAR","title":"VARCHAR","praiseCount":"INTEGER"}]')) t(x)
  union all select ch.title, 'critique', x.videoId, x.title, x.critiqueCount from analysis_comments_channel a join channels ch on ch.id=a.channel_id, unnest(from_json(a.data->'$.videosByCritique','[{"videoId":"VARCHAR","title":"VARCHAR","critiqueCount":"INTEGER"}]')) t(x)
  union all select ch.title, 'questions', x.videoId, x.title, x.questionCount from analysis_comments_channel a join channels ch on ch.id=a.channel_id, unnest(from_json(a.data->'$.videosByQuestions','[{"videoId":"VARCHAR","title":"VARCHAR","questionCount":"INTEGER"}]')) t(x)
  union all select ch.title, 'purchase', x.videoId, x.title, x.purchaseSignals from analysis_comments_channel a join channels ch on ch.id=a.channel_id, unnest(from_json(a.data->'$.videosByPurchase','[{"videoId":"VARCHAR","title":"VARCHAR","purchaseSignals":"INTEGER"}]')) t(x)
  union all select ch.title, 'comments', x.videoId, x.title, x.count from analysis_comments_channel a join channels ch on ch.id=a.channel_id, unnest(from_json(a.data->'$.videosByComments','[{"videoId":"VARCHAR","title":"VARCHAR","count":"INTEGER"}]')) t(x)
)
select k, ct, vid, title, v from (select *, row_number() over (partition by k order by v desc) r from l) where r<=2 order by k, r;

-- comment_counts: most comments in the last fetch
select ch.title, v.id, v.title, cc.total_fetched from comment_counts cc join videos v on v.id=cc.video_id join channels ch on ch.id=v.channel_id order by cc.total_fetched desc limit 2;

-- channel totals
select ch.title, (a.data->>'$.totalComments')::int total from analysis_comments_channel a join channels ch on ch.id=a.channel_id order by total desc limit 1;
select ch.title, (a.data->>'$.creatorReplies')::int creator_replies from analysis_comments_channel a join channels ch on ch.id=a.channel_id order by 2 desc limit 1;
select sum((data->>'$.totalComments')::int) all_comments, sum((data->>'$.creatorReplies')::int) all_creator_replies,
  round(100.0*all_creator_replies/all_comments,1) pct from analysis_comments_channel;

-- most comments per 1000 views (same filter as 12): absolute max, and max relative to the channel median
with base as (
 select ch.title ct, v.id, v.title, cc.total_fetched, s.views, 1000.0*cc.total_fetched/s.views cpk
 from videos v join channels ch on ch.id=v.channel_id join comment_counts cc on cc.video_id=v.id join video_stats_latest s on s.video_id=v.id
 where v.published_at >= '2026-08-24' and v.published_at < '2026-10-04' and v.last_polled_at >= '2026-10-17' and v.poll_tier in ('hot','warm')
   and not cc.comments_disabled and cc.last_fetched_at >= '2026-10-05' and s.views >= 1000 and not v.is_short),
b2 as (select *, cpk/median(cpk) over (partition by ct) rel, count(*) over (partition by ct) n_channel from base)
select ct, id, title, total_fetched, views, round(cpk,1) cpk, round(rel,1) x_channel_median, n_channel
from b2 where cpk=(select max(cpk) from b2) or rel=(select max(rel) from b2 where n_channel>=3) order by cpk desc;

-- highest question rate among videos with >= 300 comments (videosByQuestions has questionRate)
select ch.title, x.videoId, x.title, x.questionCount, round(x.questionRate,1) question_rate
from analysis_comments_channel a join channels ch on ch.id=a.channel_id,
 unnest(from_json(a.data->'$.videosByQuestions','[{"videoId":"VARCHAR","title":"VARCHAR","questionCount":"INTEGER","questionRate":"DOUBLE"}]')) t(x)
where x.questionCount*100.0/x.questionRate >= 300 order by x.questionRate desc limit 2;
