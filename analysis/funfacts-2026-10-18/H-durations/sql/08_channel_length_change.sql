-- First 50 vs last 50 long-form videos (no Shorts, no livestreams) per channel with >= 100.
with lf as (select v.*, c.title ct,
              row_number() over (partition by channel_id order by published_at) rn,
              count(*) over (partition by channel_id) cnt
            from videos v join channels c on c.id = v.channel_id
            where not is_short and not was_livestream)
select ct, cnt,
  round(median(duration_s) filter (where rn <= 50)/60.0, 1) first50_min,
  round(median(duration_s) filter (where rn > cnt-50)/60.0, 1) last50_min,
  round(median(duration_s) filter (where rn > cnt-50) / median(duration_s) filter (where rn <= 50), 2) ratio,
  min(published_at) filter (where rn <= 50)::date first50_from,
  max(published_at) filter (where rn <= 50)::date first50_to,
  min(published_at) filter (where rn > cnt-50)::date last50_from
from lf group by ct, cnt having cnt >= 100 order by ratio desc;
-- yearly medians for the two extremes
select c.title, year(published_at) y, count(*) n, round(median(duration_s)/60.0, 1) median_min
from videos v join channels c on c.id = v.channel_id
where not is_short and not was_livestream and c.title in ('SmarthomeAssistent', 'Techpool')
group by 1, 2 order by 1, 2;
