-- Thumbnail records: biggest file (thumbnails.bytes), most faces and most text words (thumbnail_features)
(select 'bytes' kind, t.video_id, c.title channel, v.title, t.bytes val, t.width||'x'||t.height extra
 from thumbnails t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id order by t.bytes desc nulls last limit 4)
union all
(select 'faces', f.video_id, c.title, v.title, (f.data->>'$.faces')::int, f.data->>'$.width'
 from thumbnail_features f join videos v on v.id=f.video_id join channels c on c.id=v.channel_id order by 5 desc nulls last limit 6)
union all
(select 'text words', f.video_id, c.title, v.title, (f.data->>'$.textWords')::int, f.data->>'$.textCoverage'
 from thumbnail_features f join videos v on v.id=f.video_id join channels c on c.id=v.channel_id order by 5 desc nulls last limit 6);
