-- Video with the most prices spoken (analysis_video.data.pricesSpoken), and with the most numbers spoken.
select a.video_id, c.title as channel, v.title, v.duration_s, (a.data->>'$.pricesSpoken')::int as prices,
       (a.data->>'$.numbersSpoken')::int as numbers
from analysis_video a join videos v on v.id = a.video_id join channels c on c.id = v.channel_id
order by prices desc limit 3;

select a.video_id, c.title as channel, v.title, v.duration_s, (a.data->>'$.numbersSpoken')::int as numbers
from analysis_video a join videos v on v.id = a.video_id join channels c on c.id = v.channel_id
order by numbers desc limit 3;
