-- Fastest / slowest talker per video: analysis_video paceStats.meanWpm,
-- videos with >= 500 transcript tokens and duration >= 180 s (to avoid tiny clips)
with a as (
  select a.video_id, (a.data->>'$.paceStats.meanWpm')::double wpm, (a.data->>'$.tokenCount')::int tokens
  from analysis_video a)
(select 'fastest' kind, v.id, c.title channel, v.title, round(wpm,1) wpm, tokens, v.duration_s
 from a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
 where tokens>=500 and v.duration_s>=180 order by wpm desc limit 5)
union all
(select 'slowest', v.id, c.title, v.title, round(wpm,1), tokens, v.duration_s
 from a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
 where tokens>=500 and v.duration_s>=180 order by wpm asc limit 5);
