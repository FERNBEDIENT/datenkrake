select v.id, c.title ch, v.title, length(v.title) len from videos v join channels c on c.id=v.channel_id order by len desc limit 4
;
select v.id, c.title ch, v.title, length(v.title) len from videos v join channels c on c.id=v.channel_id order by len, v.id limit 6
;
-- distinct titles per video
select t.video_id, c.title ch, v.title, count(distinct t.title) n, count(*) rows_ from video_titles t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id group by all order by n desc limit 4
;
select count(*) from video_titles
;
-- thumbnails per video
select t.video_id, c.title ch, v.title, count(*) n, count(distinct phash) nd from thumbnails t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id group by all order by n desc, nd desc limit 4
;
select count(*) from thumbnails
;
-- bundles per video
select vv.video_id, c.title ch, v.title, count(*) n, count(distinct title_id) nt, count(distinct thumbnail_id) nth from video_variants vv join videos v on v.id=vv.video_id join channels c on c.id=v.channel_id group by all order by n desc limit 4
;
select count(*) from video_variants
;
-- longest-lived non-canonical title (span first..last seen)
select t.video_id, c.title ch, t.title, t.first_seen_at, t.last_seen_at, epoch(t.last_seen_at-t.first_seen_at)/86400 span_days, t.observation_n from video_titles t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id
where not t.is_canonical order by span_days desc limit 5
;
select t.video_id, t.title, t.is_canonical, t.first_seen_at, t.last_seen_at, observation_n from video_titles t where video_id='MG0QDxCwWZo' order by first_seen_at
