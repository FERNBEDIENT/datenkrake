-- Longest gap between caption segments (analysis_video.data.pauseStats.maxGapS), overall and excluding livestreams.
select a.video_id, c.title as channel, v.title, v.was_livestream, (a.data->>'$.pauseStats.maxGapS')::double as gap_s,
       (a.data->>'$.pauseStats.longestGaps[0].atSecond')::double as at_second
from analysis_video a join videos v on v.id = a.video_id join channels c on c.id = v.channel_id
qualify row_number() over (partition by v.was_livestream order by (a.data->>'$.pauseStats.maxGapS')::double desc) = 1;
