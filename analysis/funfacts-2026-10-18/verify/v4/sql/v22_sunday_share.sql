-- G088: share of uploads on a Sunday (Berlin local), channels with >= 100 videos
with v as (select c.title ch, dayofweek(timezone('Europe/Berlin', v.published_at::TIMESTAMPTZ)) dow, v.is_short, v.published_at from videos v join channels c on c.id=v.channel_id)
select ch, count(*) n, sum((dow=0)::INT) sun, round(100.0*avg((dow=0)::INT),1) sun_pct, round(100.0*avg((dow=0)::INT) filter (where not is_short),1) sun_pct_long,
  round(100.0*avg((dow=0)::INT) filter (where published_at>='2024-01-01'),1) sun_pct_since24 from v group by 1 having count(*)>=100 order by sun_pct desc;
