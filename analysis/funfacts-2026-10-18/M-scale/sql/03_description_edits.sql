-- Share of videos whose description changed at least once (more than one distinct video_descriptions row).
-- Window = published on/after 2026-05-29 (first video_descriptions row).
with x as (
  select v.id, v.channel_id, v.is_short, v.published_at >= '2026-05-29' as in_window, count(d.id) as n
  from videos v join video_descriptions d on d.video_id = v.id group by all)
select in_window, is_short, count(*) as videos, sum((n > 1)::int) as changed,
       round(avg((n > 1)::int), 3) as share_changed
from x group by all order by all;
-- long-form in window, without Alles Automatisch (pre-scheduled uploads)
with x as (
  select v.id, v.channel_id, count(d.id) as n
  from videos v join video_descriptions d on d.video_id = v.id
  where v.published_at >= '2026-05-29' and not v.is_short group by all)
select count(*) as videos, sum((n > 1)::int) as changed, round(avg((n > 1)::int),3) as share,
       count(distinct channel_id) filter (where n > 1) as channels_with_edits
from x join channels c on c.id = x.channel_id where c.title <> 'Alles Automatisch';
-- when the first change shows up, and what it does
with d2 as (
  select d.video_id, d.description, d.first_seen_at,
         row_number() over (partition by d.video_id order by d.first_seen_at) as rn
  from video_descriptions d join videos v on v.id = d.video_id
  where v.published_at >= '2026-05-29' and not v.is_short),
p as (
  select a.video_id, b.first_seen_at as changed_at,
         len(a.description) - len(replace(a.description, 'http', '')) as http1,
         len(b.description) - len(replace(b.description, 'http', '')) as http2,
         len(a.description) as len1, len(b.description) as len2
  from d2 a join d2 b on a.video_id = b.video_id and a.rn = 1 and b.rn = 2)
select count(*) as first_edits,
       round(median(epoch(p.changed_at - v.published_at)/3600.0), 1) as median_hours_after_publish,
       round(avg((http2 > http1)::int), 3) as share_adding_links,
       round(avg((len2 > len1)::int), 3) as share_getting_longer
from p join videos v on v.id = p.video_id;
