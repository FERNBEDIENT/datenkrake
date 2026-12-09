-- videos published after their channel was onboarded (channel first_seen_at) and inside the stats window
with x as (select v.id, c.title ch, v.published_at, v.first_seen_at, epoch(v.first_seen_at - v.published_at) lag_s
  from videos v join channels c on c.id=v.channel_id where v.published_at > c.first_seen_at)
select count(*) n, median(lag_s)/60 med_min, count(*) filter (where lag_s<0) n_neg from x
;
with x as (select v.id, c.title ch, v.published_at, v.first_seen_at, epoch(v.first_seen_at - v.published_at) lag_s
  from videos v join channels c on c.id=v.channel_id where v.published_at > c.first_seen_at)
select id, ch, published_at, first_seen_at, lag_s/86400 lag_d from x order by lag_s desc limit 8
;
with x as (select v.id, c.title ch, v.published_at, v.first_seen_at, epoch(v.first_seen_at - v.published_at) lag_s
  from videos v join channels c on c.id=v.channel_id where v.published_at > c.first_seen_at)
select id, ch, published_at, first_seen_at, lag_s from x where lag_s >= 0 order by lag_s limit 3
;
-- channel onboarding of pixeledi
select title, first_seen_at from channels where id='UCJyUUL1IvGZCMTKK_nAIINA'
;
-- did the stats series of CWdQZ1HNbcQ start low (a video that just went public) or high (sat unseen)?
select video_id, min(observed_at), arg_min(views, observed_at) first_views from video_stats where video_id in ('CWdQZ1HNbcQ','9q32mSBmYYM') group by 1
;
select video_id, observed_at, views, likes from (select *, row_number() over (partition by video_id order by observed_at) rn from video_stats where video_id in ('CWdQZ1HNbcQ','9q32mSBmYYM','WYwpzGK32Q8')) where rn<=4 order by video_id, observed_at
;
-- among the late-noticed set: how many had a first poll of 0..9 views (went public when we saw them)
with x as (select v.id, epoch(v.first_seen_at - v.published_at)/86400 lag_d from videos v join channels c on c.id=v.channel_id where v.published_at > c.first_seen_at),
f as (select video_id, arg_min(views, observed_at) v0 from video_stats where views > 0 group by 1)
select x.id, round(lag_d,1) lag_d, f.v0 first_nonzero_views from x left join f on f.video_id=x.id order by lag_d desc limit 10
;
select count(*) n_obs, max(observed_at) last_obs, max(views) mx from video_stats where video_id='CWdQZ1HNbcQ'
;
-- alternative: published from 2026-06-28 (after onboarding waves), video has non-zero views at some point
with x as (select v.id, c.title ch, v.published_at, v.first_seen_at, epoch(v.first_seen_at - v.published_at)/86400 lag_d from videos v join channels c on c.id=v.channel_id where v.published_at > c.first_seen_at and v.published_at >= '2026-06-28'),
f as (select video_id, arg_min(views, observed_at) v0 from video_stats where views > 0 group by 1)
select x.*, f.v0 first_nonzero_views from x join f on f.video_id=x.id order by lag_d desc limit 5
