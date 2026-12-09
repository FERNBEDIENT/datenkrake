-- comments_disabled: total, and how many were last fetched before the video went public.
select count(*) disabled,
  count(*) filter (where cc.last_fetched_at < v.published_at) fetched_before_publish,
  count(*) filter (where cc.last_fetched_at >= v.published_at) fetched_after_publish
from comment_counts cc join videos v on v.id=cc.video_id where cc.comments_disabled;

-- by format
select case when v.is_short then 'short' when v.was_livestream then 'livestream' else 'video' end fmt,
  count(*) n, count(*) filter (where cc.comments_disabled) disabled, round(100.0*disabled/n,2) pct,
  count(*) filter (where cc.comments_disabled and cc.last_fetched_at >= v.published_at) disabled_after_publish,
  round(100.0*disabled_after_publish/n,2) pct_after_publish
from comment_counts cc join videos v on v.id=cc.video_id group by 1 order by 1;

-- by publish month since 2026-01
select date_trunc('month',v.published_at) m, count(*) n, count(*) filter (where cc.comments_disabled) disabled,
  count(*) filter (where cc.comments_disabled and cc.last_fetched_at < v.published_at) before_publish
from comment_counts cc join videos v on v.id=cc.video_id where v.published_at >= '2026-01-01' group by 1 order by 1;

-- by channel, disabled after publish
select ch.title, count(*) n, count(*) filter (where cc.comments_disabled and cc.last_fetched_at >= v.published_at) disabled_after_publish,
  count(*) filter (where cc.comments_disabled and cc.last_fetched_at >= v.published_at and v.was_livestream) of_which_livestream
from comment_counts cc join videos v on v.id=cc.video_id join channels ch on ch.id=v.channel_id group by 1 order by 3 desc limit 5;
