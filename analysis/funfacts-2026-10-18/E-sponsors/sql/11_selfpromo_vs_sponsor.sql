select category, count(*) n_segments, count(distinct video_id) n_videos, round(sum(end_ms-start_ms)/1000.0) total_s,
 round(median((end_ms-start_ms)/1000.0),1) median_s, round(max((end_ms-start_ms)/1000.0),1) max_s
from ad_segments where source='sponsorblock' group by 1 order by total_s desc;
-- longest and shortest single sponsor segment
(select 'longest' k, a.video_id, c.title ch, v.title, round((end_ms-start_ms)/1000.0,1) len_s, round(start_ms/1000.0) start_s, a.duration_ms/1000 dur_s
 from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id where source='sponsorblock' and category='sponsor' order by end_ms-start_ms desc limit 1)
union all
(select 'shortest', a.video_id, c.title, v.title, round((end_ms-start_ms)/1000.0,1), round(start_ms/1000.0), a.duration_ms/1000
 from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id where source='sponsorblock' and category='sponsor' order by end_ms-start_ms asc limit 1);
