-- "Silent" late surges: best 7-day window per video at age >= 14 days with >= 10 000 views gained
-- and fewer than 0.5 likes per 1 000 of those views (likes known at both ends).
-- Same daily construction and gap rules as 12_surge_without_likes.sql.
with s as (select video_id, observed_at::date d_day, max(views) v, max(likes) l
           from video_stats where views > 0 and observed_at >= timestamp '2026-06-08' group by all),
w as (select a.video_id, a.d_day d0, b.d_day d1, a.v v0, b.v v1, a.l l0, b.l l1
      from s a join s b on a.video_id = b.video_id and b.d_day = a.d_day + 7
      where not (a.d_day < date '2026-08-16' and b.d_day > date '2026-08-06')),
r as (select w.*, row_number() over (partition by video_id order by v1 - v0 desc) rn from w),
x as (select r.*, v.title, v.is_short, c.title channel, r.d0 - v.published_at::date age_days
      from r join videos v on v.id = r.video_id join channels c on c.id = v.channel_id
      where rn = 1 and r.d0 - v.published_at::date >= 14 and r.v1 - r.v0 >= 10000 and r.l0 is not null and r.l1 is not null)
select (1000.0 * (l1 - l0) / (v1 - v0) < 0.5) silent, is_short, count(*) n,
       sum(v1 - v0) views_gained, sum(l1 - l0) likes_gained,
       list(channel || ' | ' || video_id || ' | ' || d0 || ' | +' || (v1 - v0) || ' views, +' || (l1 - l0) || ' likes | ' || title order by v1 - v0 desc)
         filter (where 1000.0 * (l1 - l0) / (v1 - v0) < 0.5) as videos
from x group by all order by 1 desc, 2;
