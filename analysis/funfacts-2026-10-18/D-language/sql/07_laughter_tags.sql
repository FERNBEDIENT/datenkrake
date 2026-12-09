-- Sound tags YouTube's auto captions insert, e.g. [Gelächter], [Schnauben], [Räuspern], [seufzt], [ __ ] (bleeped word).
-- Count per channel, and per hour of transcript.
with seg as (select s.video_id, lower(s.text) as t from transcript_segments s),
per_video as (
  select video_id,
         sum(len(regexp_extract_all(t, '\[gelächter\]'))) as lach,
         sum(len(regexp_extract_all(t, '\[schnauben\]'))) as schnauben,
         sum(len(regexp_extract_all(t, '\[räuspern\]'))) as raeuspern,
         sum(len(regexp_extract_all(t, '\[seufzt\]'))) as seufzt,
         sum(len(regexp_extract_all(t, '\[ __ \]'))) as bleep
  from seg group by 1)
select c.title as channel, count(*) as videos,
       round(sum((a.data->>'$.durationSeconds')::double) / 3600, 1) as transcript_hours,
       sum(lach) as gelaechter, round(sum(lach) / (sum((a.data->>'$.durationSeconds')::double) / 3600), 1) as gelaechter_per_hour,
       count(*) filter (where lach > 0) as videos_with_gelaechter,
       sum(schnauben) as schnauben, sum(raeuspern) as raeuspern, sum(seufzt) as seufzt, sum(bleep) as bleeps
from per_video p join videos v on v.id = p.video_id join channels c on c.id = v.channel_id
join analysis_video a on a.video_id = p.video_id
group by 1 order by gelaechter desc limit 10;

with seg as (select lower(text) as t from transcript_segments)
select sum(len(regexp_extract_all(t, '\[gelächter\]'))) as gelaechter_total,
       sum(len(regexp_extract_all(t, '\[ __ \]'))) as bleeps_total,
       sum(len(regexp_extract_all(t, '\[musik\]'))) as musik_total from seg;
