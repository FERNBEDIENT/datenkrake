-- Caption segment text (lowercased, punctuation removed, >= 15 characters, sound tags excluded) that appears in the most
-- different videos, and in the most different channels.
with s as (
  select s.video_id, v.channel_id, trim(regexp_replace(lower(s.text), '[^a-zäöüß0-9 ]', '', 'g')) as t
  from transcript_segments s join videos v on v.id = s.video_id)
select t, count(distinct video_id) as videos, count(distinct channel_id) as channels
from s where length(t) >= 15 and t not in ('musik', 'applaus', 'gelächter')
group by t order by videos desc limit 3;

with s as (
  select s.video_id, v.channel_id, trim(regexp_replace(lower(s.text), '[^a-zäöüß0-9 ]', '', 'g')) as t
  from transcript_segments s join videos v on v.id = s.video_id)
select t, count(distinct video_id) as videos, count(distinct channel_id) as channels
from s where length(t) >= 15 and t not in ('musik', 'applaus', 'gelächter') and contains(t, ' ')
group by t order by channels desc, videos desc limit 3;
