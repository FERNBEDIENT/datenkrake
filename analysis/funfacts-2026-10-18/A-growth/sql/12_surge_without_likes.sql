-- Late surges: the biggest 7-day view gain per video at age >= 14 days, with the likes gained in
-- the same 7 days and the video's like rate before the surge (likes per 1 000 views at the start).
-- Daily value = max views / max likes per UTC day, zero view rows dropped; both ends must exist,
-- outside the ramp-up (from 2026-06-08) and not spanning the blackout (2026-08-07..08-15).
with s as (select video_id, observed_at::date d_day, max(views) v, max(likes) l
           from video_stats where views > 0 and observed_at >= timestamp '2026-06-08' group by all),
w as (select a.video_id, a.d_day d0, b.d_day d1, a.v v0, b.v v1, a.l l0, b.l l1
      from s a join s b on a.video_id = b.video_id and b.d_day = a.d_day + 7
      where not (a.d_day < date '2026-08-16' and b.d_day > date '2026-08-06')),
r as (select w.*, row_number() over (partition by video_id order by v1 - v0 desc) rn from w)
select r.video_id, c.title channel, v.title, v.is_short, v.published_at::date published, r.d0, r.d1,
       r.d0 - v.published_at::date age_days_at_start, r.v0, r.v1, r.v1 - r.v0 views_gained,
       r.l1 - r.l0 likes_gained,
       round(1000.0 * (r.l1 - r.l0) / (r.v1 - r.v0), 2) likes_per_1000_in_surge,
       round(1000.0 * r.l0 / r.v0, 1) likes_per_1000_before
from r join videos v on v.id = r.video_id join channels c on c.id = v.channel_id
where rn = 1 and r.d0 - v.published_at::date >= 14 and r.v1 - r.v0 >= 20000
order by views_gained desc limit 20;
