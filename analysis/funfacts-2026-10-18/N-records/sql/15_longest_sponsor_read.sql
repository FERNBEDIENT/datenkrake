-- Longest single SponsorBlock 'sponsor' segment
select a.video_id, c.title channel, v.title, round((a.end_ms-a.start_ms)/1000.0,1) as seconds,
  round(a.start_ms/1000.0) start_s, round(a.duration_ms/1000.0) video_s,
  count(*) over () n_segments, count(distinct a.video_id) over () n_videos
from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
where a.source='sponsorblock' and a.category='sponsor'
order by seconds desc limit 5;
