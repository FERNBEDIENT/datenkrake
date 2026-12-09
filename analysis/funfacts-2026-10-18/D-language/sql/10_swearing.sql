-- Swear words per 100 000 words. List: scheiße, scheisse, scheiß*, scheiss*, verdammt*, mist, kacke, shit, fuck*.
-- ("krass" and "geil" are not counted.) Plus YouTube's bleep "[ __ ]" in auto captions, counted separately.
with tok as (
  select v.channel_id,
         unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) as w
  from transcript_segments s join videos v on v.id = s.video_id),
agg as (
  select channel_id, count(*) filter (where w <> '') as words,
         count(*) filter (where w in ('scheiße', 'scheisse', 'mist', 'kacke', 'shit')
                             or w like 'scheiß%' or w like 'scheiss%' or w like 'verdammt%' or w like 'fuck%') as swears,
         count(*) filter (where w = 'geil') as geil,
         count(*) filter (where w = 'krass') as krass
  from tok group by 1)
select c.title as channel, words, swears, round(100000.0 * swears / words, 1) as swears_per_100k, geil, krass
from agg join channels c on c.id = agg.channel_id
where words >= 100000
order by swears_per_100k desc;

with tok as (
  select unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) as w
  from transcript_segments s)
select count(*) filter (where w <> '') as words,
       count(*) filter (where w in ('scheiße', 'scheisse', 'mist', 'kacke', 'shit')
                           or w like 'scheiß%' or w like 'scheiss%' or w like 'verdammt%' or w like 'fuck%') as swears,
       count(*) filter (where w = 'geil') as geil, count(*) filter (where w = 'krass') as krass,
       count(*) filter (where w = 'super') as super, count(*) filter (where w = 'cool') as cool
from tok;

-- T-Flow Smart Home: the word after "verdammt"
select regexp_extract(lower(s.text), 'verdammt\w*\s+(\w+)', 1) as next_word, count(*) as n
from transcript_segments s join videos v on v.id = s.video_id join channels c on c.id = v.channel_id
where c.title = 'T-Flow Smart Home' and lower(s.text) like '%verdammt%'
group by 1 order by 2 desc limit 5;
