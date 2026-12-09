-- Candidate 09 (data note): half the long-form uploads in the window carry
-- was_livestream, and almost all of them are normal-length videos (premieres).
-- Part 1: totals. Part 2 (second query): channels by share of Streams-tab long-form.
select count(*) long_form,
       count(*) filter (where was_livestream) streams_tab,
       count(*) filter (where was_livestream and duration_s < 3600) streams_tab_under_1h,
       round(100.0 * count(*) filter (where was_livestream) / count(*), 1) pct_streams_tab,
       median(duration_s) filter (where was_livestream) / 60.0 median_min_streams_tab,
       median(duration_s) filter (where not was_livestream) / 60.0 median_min_videos_tab
from videos
where not coalesce(is_short, false) and published_at >= timestamp '2026-05-25';
-- @@
select c.title channel, count(*) long_form, count(*) filter (where v.was_livestream) streams_tab,
       round(100.0 * count(*) filter (where v.was_livestream) / count(*), 0) pct
from videos v join channels c on c.id = v.channel_id
where not coalesce(v.is_short, false) and v.published_at >= timestamp '2026-05-25'
group by 1 having count(*) >= 5 order by pct desc, long_form desc;
