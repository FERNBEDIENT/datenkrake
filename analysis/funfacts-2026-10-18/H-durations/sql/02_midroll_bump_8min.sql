-- Counts of long-form videos (no Shorts, no livestreams) just below and just above
-- the 8:00 and 10:00 mid-roll thresholds, by period.
select case when published_at < '2020-01-01' then '2008-2019'
            when published_at < '2022-01-01' then '2020-2021' else '2022-2026' end per,
  count(*) filter (where duration_s between 420 and 449) "7:00-7:29",
  count(*) filter (where duration_s between 450 and 479) "7:30-7:59",
  count(*) filter (where duration_s between 480 and 509) "8:00-8:29",
  count(*) filter (where duration_s between 510 and 539) "8:30-8:59",
  count(*) filter (where duration_s between 570 and 599) "9:30-9:59",
  count(*) filter (where duration_s between 600 and 629) "10:00-10:29",
  count(*) filter (where duration_s between 630 and 659) "10:30-10:59"
from videos where not is_short and not was_livestream group by 1 order by 1;
-- per channel, 2022 onwards
select c.title, count(*) filter (where duration_s between 450 and 479) below_8,
       count(*) filter (where duration_s between 480 and 509) above_8
from videos v join channels c on c.id = v.channel_id
where not is_short and not was_livestream and published_at >= '2022-01-01'
group by 1 having below_8 + above_8 >= 8 order by above_8 - below_8 desc;
-- how many channels have more above than below (2022+, at least 4 in the window)
with x as (select channel_id, count(*) filter (where duration_s between 450 and 479) b,
                  count(*) filter (where duration_s between 480 and 509) a
           from videos where not is_short and not was_livestream and published_at >= '2022-01-01' group by 1)
select count(*) channels, count(*) filter (where a > b) more_above, count(*) filter (where a < b) more_below
from x where a + b >= 4;
-- Steuer dein Leben since 2024
select count(*) filter (where duration_s between 450 and 479) below_8,
       count(*) filter (where duration_s between 480 and 509) above_8,
       count(*) filter (where duration_s between 480 and 485) first_5s, count(*) n
from videos v join channels c on c.id = v.channel_id
where c.title = 'Steuer dein Leben' and not is_short and not was_livestream and published_at >= '2024-01-01';
