-- Transcript records from analysis_video:
-- most words (tokenCount), most fillers per 1 000 words (fillerRate, min 1 000 tokens),
-- longest single word (longestWords[0]), longest pause (pauseStats.maxGapS)
with a as (
  select video_id, (data->>'$.tokenCount')::int tokens, (data->>'$.fillerRate')::double filler_rate,
    (data->>'$.fillerCount')::int fillers,
    (data->>'$.longestWords[0].len')::int wlen, data->>'$.longestWords[0].word' word,
    (data->>'$.pauseStats.maxGapS')::double max_gap,
    (data->>'$.pauseStats.longestGaps[0].atSecond')::double gap_at
  from analysis_video)
(select 'most words' kind, a.video_id, c.title channel, v.title, a.tokens::double val, null::varchar extra, v.duration_s
 from a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id order by a.tokens desc limit 4)
union all
(select 'fillers per 1000', a.video_id, c.title, v.title, round(a.filler_rate,1), a.fillers||' of '||a.tokens, v.duration_s
 from a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id where a.tokens >= 1000 order by a.filler_rate desc limit 4)
union all
(select 'longest word', a.video_id, c.title, v.title, a.wlen, a.word, v.duration_s
 from a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id order by a.wlen desc limit 12)
union all
(select 'longest pause', a.video_id, c.title, v.title, round(a.max_gap,1), 'at s '||round(a.gap_at), v.duration_s
 from a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id order by a.max_gap desc nulls last limit 6);
