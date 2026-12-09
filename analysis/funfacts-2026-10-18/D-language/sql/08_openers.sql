-- Openers: analysis_video.data.opener (first ~30 words, lowercased). Tag words "musik", "applaus", "gelächter" removed.
-- Long-form videos with >= 300 tokens.
with o as (
  select v.channel_id, year(v.published_at) as yr,
         list_filter(string_split_regex(trim(regexp_replace(lower(a.data->>'$.opener'), '[^a-zäöüß0-9 ]', '', 'g')), '\s+'),
                     x -> x not in ('musik', 'applaus', 'gelächter', '')) as w
  from analysis_video a join videos v on v.id = a.video_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300),
f as (select channel_id, yr, array_to_string(w[1:1], ' ') as w1, array_to_string(w[1:3], ' ') as w3,
             array_to_string(w[1:4], ' ') as w4, array_to_string(w[1:8], ' ') as w8 from o)
-- corpus: first word
select w1 as first_word, count(*) as videos, round(100.0 * count(*) / sum(count(*)) over (), 1) as pct
from f group by 1 order by 2 desc limit 10;

with o as (
  select v.channel_id, year(v.published_at) as yr,
         list_filter(string_split_regex(trim(regexp_replace(lower(a.data->>'$.opener'), '[^a-zäöüß0-9 ]', '', 'g')), '\s+'),
                     x -> x not in ('musik', 'applaus', 'gelächter', '')) as w
  from analysis_video a join videos v on v.id = a.video_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300),
f as (select channel_id, yr, array_to_string(w[1:4], ' ') as w4, array_to_string(w[1:8], ' ') as w8 from o),
top4 as (select channel_id, w4, count(*) as n, row_number() over (partition by channel_id order by count(*) desc) as rk from f group by 1, 2),
tot as (select channel_id, count(*) as videos from f group by 1)
-- per channel: most common 4-word opener and its share
select c.title as channel, t.videos, p.w4 as top_opener_4_words, p.n, round(100.0 * p.n / t.videos, 1) as pct
from top4 p join tot t using (channel_id) join channels c on c.id = p.channel_id
where p.rk = 1 and t.videos >= 20 order by pct desc limit 12;

-- WeLoveTech by year: share opening with "hallo und herzlich willkommen", and the exact 8-word opener
with o as (
  select v.channel_id, year(v.published_at) as yr,
         list_filter(string_split_regex(trim(regexp_replace(lower(a.data->>'$.opener'), '[^a-zäöüß0-9 ]', '', 'g')), '\s+'),
                     x -> x not in ('musik', 'applaus', 'gelächter', '')) as w
  from analysis_video a join videos v on v.id = a.video_id join channels c on c.id = v.channel_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300 and c.title = 'WeLoveTech')
select yr, count(*) as videos,
       count(*) filter (where array_to_string(w[1:4], ' ') = 'hallo und herzlich willkommen') as hallo_herzlich_willkommen,
       count(*) filter (where array_to_string(w[1:8], ' ') = 'hallo und herzlich willkommen zu einem neuen video') as exact_8_words
from o group by 1 order by 1;

-- c't 3003: "guckt mal hier" as first three words
with o as (
  select list_filter(string_split_regex(trim(regexp_replace(lower(a.data->>'$.opener'), '[^a-zäöüß0-9 ]', '', 'g')), '\s+'),
                     x -> x not in ('musik', 'applaus', 'gelächter', '')) as w
  from analysis_video a join videos v on v.id = a.video_id join channels c on c.id = v.channel_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300 and c.title = 'c''t 3003')
select count(*) as videos, count(*) filter (where array_to_string(w[1:3], ' ') = 'guckt mal hier') as guckt_mal_hier from o;

-- haus:automation by year: share opening with "hallo und herzlich willkommen", and what replaced it
with o as (
  select year(v.published_at) as yr,
         list_filter(string_split_regex(trim(regexp_replace(lower(a.data->>'$.opener'), '[^a-zäöüß0-9 ]', '', 'g')), '\s+'),
                     x -> x not in ('musik', 'applaus', 'gelächter', '')) as w
  from analysis_video a join videos v on v.id = a.video_id join channels c on c.id = v.channel_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300 and c.title = 'haus:automation')
select case when yr <= 2024 then '2017-2024' else '2025-2026' end as period, count(*) as videos,
       count(*) filter (where array_to_string(w[1:4], ' ') = 'hallo und herzlich willkommen') as hallo_herzlich_willkommen,
       mode(array_to_string(w[1:3], ' ')) as most_common_3_words
from o where yr >= 2017 group by 1 order by 1;
