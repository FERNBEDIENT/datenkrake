select a.video_id, c.title ch, v.title, (a.end_ms - a.start_ms)/1000.0 len_s, a.start_ms/1000.0 st, a.duration_ms/1000 dur from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id
where a.source='sponsorblock' and a.category='sponsor' order by len_s desc limit 5
;
select category, count(*), count(distinct video_id) from ad_segments where source='sponsorblock' group by 1
;
select a.video_id, c.title ch, v.title, count(*) n, count(*) filter (where source='sponsorblock') sb, count(*) filter (where source='transcript') tr from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id group by all order by n desc limit 4
;
select source, category, start_ms, end_ms from ad_segments where video_id='j5ZpnZKAZJs' order by start_ms
;
-- longest sponsorblock segment of any category
select a.video_id, category, (a.end_ms - a.start_ms)/1000.0 len_s from ad_segments a where source='sponsorblock' order by len_s desc limit 3
;
-- SponsorBlock sponsor segments per video (one row = one marked read)
select a.video_id, c.title ch, count(*) n from ad_segments a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id where source='sponsorblock' and category='sponsor' group by all order by n desc limit 4
;
select a.video_id, count(*) n, list(category order by start_ms) from ad_segments a where source='sponsorblock' group by all order by n desc limit 3
;
select video_id, count(*) n from ad_segments where source='transcript' group by 1 order by n desc limit 5
