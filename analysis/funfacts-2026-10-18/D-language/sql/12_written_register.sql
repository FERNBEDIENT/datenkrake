-- Written-language connectors ("jedoch", "zudem", "außerdem") vs hesitation sounds ("äh", "ähm") per 1 000 words, per channel.
with tok as (
  select v.channel_id,
         unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) as w
  from transcript_segments s join videos v on v.id = s.video_id),
agg as (
  select channel_id, count(*) filter (where w <> '') as words,
         count(*) filter (where w = 'jedoch') as jedoch, count(*) filter (where w = 'zudem') as zudem,
         count(*) filter (where w in ('äh', 'ähm', 'öhm', 'äm')) as aeh
  from tok group by 1),
tot as (select sum(words) w, sum(jedoch) j, sum(zudem) z from agg)
select c.title as channel, (select count(*) from videos v join transcripts t on t.video_id = v.id
                            where v.channel_id = agg.channel_id and not t.no_transcript) as videos,
       words, jedoch, round(1000.0 * jedoch / words, 2) as jedoch_per_1k,
       round(1000.0 * (tot.j - jedoch) / (tot.w - words), 3) as jedoch_rest_per_1k,
       zudem, round(1000.0 * zudem / words, 2) as zudem_per_1k,
       round(1000.0 * (tot.z - zudem) / (tot.w - words), 3) as zudem_rest_per_1k,
       aeh, round(1000.0 * aeh / words, 2) as aeh_per_1k
from agg cross join tot join channels c on c.id = agg.channel_id
order by jedoch_per_1k desc limit 8;
