-- Title length pile-up at YouTube's 100-character limit. Current titles (videos.title).
-- Titles containing "@" are excluded: the API renders @handles as display names, which can
-- push a stored title past 100 characters.

-- 1) most common exact lengths, long-form videos
select length(title) as chars, count(*) as videos
from videos where title not like '%@%' and not is_short
group by 1 order by 2 desc limit 5;

-- 2) same, all videos
select length(title) as chars, count(*) as videos
from videos where title not like '%@%'
group by 1 order by 2 desc limit 3;

-- 3) is it two channels? lengths 100 vs the best other length, leaving out WeLoveTech and smartrev
with x as (
  select length(v.title) as chars, count(*) as videos
  from videos v join channels c on c.id = v.channel_id
  where v.title not like '%@%' and not v.is_short and c.title not in ('WeLoveTech', 'smartrev')
  group by 1)
select (select videos from x where chars = 100) as at_100,
       (select max(videos) from x where chars < 100) as best_other_length,
       (select arg_max(chars, videos) from x where chars < 100) as best_other_chars;

-- 4) channels that put titles exactly at 100
select c.title as channel, count(*) filter (where length(v.title) = 100) as at_100, count(*) as videos,
       round(100.0 * count(*) filter (where length(v.title) = 100) / count(*), 1) as pct
from videos v join channels c on c.id = v.channel_id
where v.title not like '%@%'
group by 1 order by at_100 desc limit 5;

-- 5) channels with at least one title at exactly 100
select count(distinct channel_id) from videos where title not like '%@%' and length(title) = 100;

-- 6) share of long-form titles at 95-100 characters by year
select year(published_at) as yr, count(*) as n,
       round(100.0 * avg((length(title) between 95 and 100)::int), 1) as pct_95_100,
       round(100.0 * avg((length(title) = 100)::int), 1) as pct_100
from videos where title not like '%@%' and not is_short and year(published_at) >= 2014
group by 1 order by 1;
