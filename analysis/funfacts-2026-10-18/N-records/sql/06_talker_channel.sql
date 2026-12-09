-- Fastest / slowest channel: analysis_channel avgWordsPerMinute
select a.channel_id, c.title channel, round((a.data->>'$.avgWordsPerMinute')::double,1) wpm,
  (a.data->>'$.videoCount')::int videos_with_transcript
from analysis_channel a join channels c on c.id=a.channel_id
order by wpm desc;
