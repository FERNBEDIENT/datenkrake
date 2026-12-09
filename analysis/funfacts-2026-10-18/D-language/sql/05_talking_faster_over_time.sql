-- Words per minute (analysis_video.data.wordsPerMinute = tokens / transcript duration), long-form only,
-- auto captions only (to keep one ASR type), at least 300 tokens and 120 s of transcript.
-- Per channel: median wpm in its first year with >= 8 such videos vs its last such year.
-- Channels need >= 3 years between those two years.
with base as (
  select v.channel_id, year(v.published_at) as yr, (a.data->>'$.wordsPerMinute')::double as wpm
  from analysis_video a join videos v on v.id = a.video_id join transcripts t on t.video_id = a.video_id
  where not v.is_short and t.is_generated
    and (a.data->>'$.tokenCount')::int >= 300 and (a.data->>'$.durationSeconds')::double >= 120),
cy as (select channel_id, yr, median(wpm) as wpm, count(*) as n from base group by 1, 2 having count(*) >= 8),
ends as (
  select channel_id, min(yr) as y0, max(yr) as y1 from cy group by 1 having max(yr) - min(yr) >= 3),
cmp as (
  select c.title as channel, e.y0, a.wpm as wpm0, a.n as n0, e.y1, b.wpm as wpm1, b.n as n1,
         b.wpm / a.wpm - 1 as change
  from ends e join cy a on a.channel_id = e.channel_id and a.yr = e.y0
              join cy b on b.channel_id = e.channel_id and b.yr = e.y1
              join channels c on c.id = e.channel_id)
select channel, y0, round(wpm0,1) wpm0, n0, y1, round(wpm1,1) wpm1, n1, round(100*change,1) as change_pct
from cmp order by change_pct desc;

with base as (
  select v.channel_id, year(v.published_at) as yr, (a.data->>'$.wordsPerMinute')::double as wpm
  from analysis_video a join videos v on v.id = a.video_id join transcripts t on t.video_id = a.video_id
  where not v.is_short and t.is_generated
    and (a.data->>'$.tokenCount')::int >= 300 and (a.data->>'$.durationSeconds')::double >= 120),
cy as (select channel_id, yr, median(wpm) as wpm, count(*) as n from base group by 1, 2 having count(*) >= 8),
ends as (select channel_id, min(yr) as y0, max(yr) as y1 from cy group by 1 having max(yr) - min(yr) >= 3),
cmp as (select b.wpm / a.wpm - 1 as change from ends e
        join cy a on a.channel_id = e.channel_id and a.yr = e.y0 join cy b on b.channel_id = e.channel_id and b.yr = e.y1)
select count(*) as channels, count(*) filter (where change > 0) as faster, count(*) filter (where change < 0) as slower,
       round(100 * median(change), 1) as median_change_pct from cmp;
