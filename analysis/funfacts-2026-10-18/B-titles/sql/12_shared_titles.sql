-- Exact same title (case-insensitive, trimmed) used by two or more channels, distinct-title counts,
-- the title used most often (Meine smarte Welt's Adventskalender, three spellings).
select lower(trim(v.title)) as title, count(distinct v.channel_id) as channels,
       list(c.title || ' ' || v.id || ' ' || v.published_at::date order by v.published_at) as uses
from videos v join channels c on c.id = v.channel_id
group by 1 having count(distinct v.channel_id) > 1
order by channels desc;

select count(*) as videos, count(distinct title) as distinct_exact,
       count(distinct lower(trim(title))) as distinct_ci from videos;

select c.title as channel, v.title, count(*) as videos
from videos v join channels c on c.id = v.channel_id
group by all order by videos desc limit 5;

select c.title as channel, count(*) as videos, min(v.published_at)::date as first, max(v.published_at)::date as last
from videos v join channels c on c.id = v.channel_id
where v.title like 'Home Assistant Adventskalender%' group by 1;
