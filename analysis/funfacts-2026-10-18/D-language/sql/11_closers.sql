-- Last word of long-form videos (analysis_video.data.closer, tag words removed), >= 300 tokens.
with o as (
  select v.channel_id,
         list_filter(string_split_regex(trim(regexp_replace(lower(a.data->>'$.closer'), '[^a-zäöüß0-9 ]', '', 'g')), '\s+'),
                     x -> x not in ('musik', 'applaus', 'gelächter', '')) as w
  from analysis_video a join videos v on v.id = a.video_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300),
l as (select channel_id, w[-1] as last_word from o where len(w) > 0)
select last_word, count(*) as videos, round(100.0 * count(*) / sum(count(*)) over (), 1) as pct,
       count(distinct channel_id) as channels
from l group by 1 order by 2 desc limit 12;

-- goodbye words anywhere in the closer, per channel
with o as (
  select v.channel_id, lower(a.data->>'$.closer') as cl
  from analysis_video a join videos v on v.id = a.video_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300)
select c.title as channel, count(*) as videos,
       count(*) filter (where cl like '%ciao%') as ciao,
       count(*) filter (where cl like '%tschüss%') as tschuess,
       count(*) filter (where cl like '%peace%') as peace,
       count(*) filter (where cl like '%servus%') as servus
from o join channels c on c.id = o.channel_id
group by 1 having count(*) >= 50 order by greatest(ciao, tschuess, peace) * 1.0 / count(*) desc limit 12;
