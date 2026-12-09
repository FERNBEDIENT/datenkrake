-- J155: comments_disabled flagged before the video went public
create temp table t as select v.id, v.is_short, v.was_livestream, v.duration_s, v.published_at, cc.comments_disabled dis, cc.last_fetched_at lf, c.title ch
 from videos v join comment_counts cc on cc.video_id=v.id join channels c on c.id=v.channel_id;
select count(*) filter (where dis) dis, count(*) filter (where dis and lf < published_at) before_pub, count(*) n from t;
select case when is_short then 'short' when was_livestream then 'stream' else 'normal' end k, count(*) n, count(*) filter (where dis and not (lf < published_at)) dis_real,
 round(100*count(*) filter (where dis and not (lf < published_at))/count(*) filter (where not (dis and lf<published_at)),1) pct
from t group by 1;
-- stream vs premiere: livestream flag with duration < 1h
select count(*) filter (where dis and not (lf<published_at)) d, count(*) from t where was_livestream and not is_short and duration_s < 3600;
select count(*) filter (where dis and not (lf<published_at)) d, count(*) from t where was_livestream and not is_short and (duration_s >= 3600 or duration_s is null);
