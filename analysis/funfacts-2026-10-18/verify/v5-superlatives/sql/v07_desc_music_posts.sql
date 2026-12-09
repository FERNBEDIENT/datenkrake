select d.video_id, c.title ch, length(d.description) len from video_descriptions d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id order by len desc limit 9
;
select count(*) from video_descriptions
;
select d.video_id, c.title ch, count(distinct d.description) n from video_descriptions d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id group by all order by n desc limit 3
;
select d.video_id, c.title ch, len(regexp_extract_all(d.description, 'https?://[^\s]+')) n_urls, len(list_distinct(regexp_extract_all(d.description, 'https?://[^\s]+'))) n_distinct from video_descriptions d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id order by n_urls desc limit 4
;
select m.video_id, c.title ch, count(*) n from music_tracks m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id group by all order by n desc limit 3
;
select count(*), count(distinct video_id) from music_tracks
;
select artist, count(*) n, count(distinct video_id) nv, list_distinct(list(c.title)) chs from music_tracks m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id where artist<>'' group by 1 order by n desc limit 3
;
select channel_id, c.title, count(*) n from channel_posts p join channels c on c.id=p.channel_id group by all order by n desc limit 4
;
select count(*), count(distinct channel_id) from channel_posts
;
select id, channel_id, votes_text, data->>'$.text' txt from channel_posts where votes_text is not null and votes_text<>'' order by try_cast(regexp_replace(regexp_extract(votes_text,'[\d.,]+'),'[.,]','','g') as int) desc nulls last limit 4
