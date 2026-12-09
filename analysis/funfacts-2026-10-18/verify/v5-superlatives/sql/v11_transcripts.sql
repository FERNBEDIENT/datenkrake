select observed_at::date d, min(subscribers), max(subscribers) from channel_stats where channel_id='UCkiS_mf8Y6YkkVThPIn8uDQ' and observed_at >= '2026-10-10' group by 1 order by 1
;
-- talkers, video level with N's stated filter (>=500 tokens, >=180 s)
select a.video_id, c.title ch, v.duration_s, (a.data->>'$.tokenCount')::int tok, (a.data->>'$.paceStats.meanWpm')::double wpm, v.is_short, v.was_livestream from analysis_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
where (a.data->>'$.tokenCount')::int >= 500 and v.duration_s >= 180 order by wpm desc limit 5
;
select a.video_id, c.title ch, v.title, v.duration_s, (a.data->>'$.tokenCount')::int tok, (a.data->>'$.paceStats.meanWpm')::double wpm from analysis_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
where (a.data->>'$.tokenCount')::int >= 500 and v.duration_s >= 180 order by wpm limit 3
;
-- alternative definition: words / duration (D-language style) for long-form >= 5 min
select a.video_id, c.title ch, v.duration_s, (a.data->>'$.tokenCount')::int tok, 60.0*(a.data->>'$.tokenCount')::int/v.duration_s wpm_dur, (a.data->>'$.paceStats.meanWpm')::double meanwpm from analysis_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
where not v.is_short and v.duration_s >= 300 order by wpm_dur desc limit 4
;
-- channel level
select a.channel_id, c.title, (a.data->>'$.avgWordsPerMinute')::double wpm, (a.data->>'$.videoCount')::int nv from analysis_channel a join channels c on c.id=a.channel_id order by wpm desc
;
-- transcript records
select a.video_id, c.title ch, (a.data->>'$.tokenCount')::int tok, v.duration_s, v.was_livestream from analysis_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id order by tok desc limit 3
;
select count(*) from analysis_video
;
select a.video_id, c.title ch, (a.data->>'$.fillerCount')::int fc, (a.data->>'$.tokenCount')::int tok, 1000.0*(a.data->>'$.fillerCount')::int/(a.data->>'$.tokenCount')::int per1k, (a.data->>'$.fillerRate')::double fr from analysis_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
where (a.data->>'$.tokenCount')::int >= 1000 order by per1k desc limit 4
;
select a.video_id, c.title ch, (a.data->>'$.pauseStats')::varchar ps, v.duration_s, v.was_livestream from analysis_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id order by (a.data->>'$.pauseStats.maxGapS')::double desc nulls last limit 3
