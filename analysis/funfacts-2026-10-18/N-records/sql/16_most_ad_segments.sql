-- Video with the most ad segments (all sources and categories), with the sponsorblock sponsor count beside it
select a.video_id, c.title channel, v.title, count(*) segments,
  count(*) filter (where source='sponsorblock' and category='sponsor') sb_sponsor,
  count(*) filter (where source='transcript') transcript_points,
  string_agg(distinct source||':'||category, ', ') kinds
from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
group by all order by segments desc limit 6;
