-- Hesitation sounds ("äh", "ähm", "öhm", "äm") and the brief's filler list per 1 000 words, per channel (>= 100 000 words).
-- The brief's list: ähm, äh, quasi, sozusagen, eigentlich, halt, genau, "im Prinzip" (counted as the token "prinzip").
with tok as (
  select v.channel_id,
         unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) as w
  from transcript_segments s join videos v on v.id = s.video_id),
agg as (
  select channel_id, count(*) filter (where w <> '') as words,
         count(*) filter (where w in ('äh', 'ähm', 'öhm', 'äm')) as aeh,
         count(*) filter (where w in ('äh', 'ähm', 'öhm', 'äm', 'quasi', 'sozusagen', 'eigentlich', 'halt', 'genau', 'prinzip')) as fillers
  from tok group by 1)
select c.title as channel, words, aeh, round(1000.0 * aeh / words, 2) as aeh_per_1k,
       round(words * 1.0 / nullif(aeh, 0)) as words_per_aeh,
       fillers, round(1000.0 * fillers / words, 2) as fillers_per_1k
from agg join channels c on c.id = agg.channel_id
where words >= 100000 order by aeh_per_1k desc;

-- per channel, which word of the brief's filler list is used most (filler champion of each channel)
with tok as (
  select v.channel_id,
         unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) as w
  from transcript_segments s join videos v on v.id = s.video_id),
f as (select channel_id, case when w in ('äh','ähm','öhm','äm') then 'äh/ähm' else w end as filler, count(*) as n
      from tok where w in ('äh', 'ähm', 'öhm', 'äm', 'quasi', 'sozusagen', 'eigentlich', 'halt', 'genau', 'prinzip') group by 1, 2)
select c.title as channel, filler, n from f join channels c on c.id = f.channel_id
qualify row_number() over (partition by channel_id order by n desc) = 1 order by n desc;
