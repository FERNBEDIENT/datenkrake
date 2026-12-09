-- Median long-form duration (no Shorts, no livestreams) and share >= 10:00 by publication year.
select year(published_at) y, count(*) n, round(median(duration_s)/60.0, 1) median_min,
       round(100*avg((duration_s >= 600)::int), 1) pct_10min_plus,
       round(100*avg((duration_s >= 480)::int), 1) pct_8min_plus,
       count(distinct channel_id) channels
from videos where not is_short and not was_livestream and published_at >= '2010-01-01'
group by 1 order by 1;
-- Within channel: 2019-2021 vs 2025-2026, channels with >= 20 long-form videos in both windows.
with x as (select channel_id,
    median(duration_s) filter (where year(published_at) between 2019 and 2021) a,
    count(*) filter (where year(published_at) between 2019 and 2021) na,
    avg((duration_s >= 600)::int) filter (where year(published_at) between 2019 and 2021) pa,
    median(duration_s) filter (where published_at >= '2025-01-01') b,
    count(*) filter (where published_at >= '2025-01-01') nb,
    avg((duration_s >= 600)::int) filter (where published_at >= '2025-01-01') pb
  from videos where not is_short and not was_livestream group by 1)
select count(*) channels, count(*) filter (where b > a) median_longer,
       round(median(b/a), 2) median_ratio, count(*) filter (where pb > pa) share10_up
from x where na >= 20 and nb >= 20;
-- sample sizes quoted in CANDIDATES.md
select count(*) filter (where published_at >= '2022-01-01') n_2022_on, count(*) filter (where published_at >= '2010-01-01') n_2010_on
from videos where not is_short and not was_livestream;
