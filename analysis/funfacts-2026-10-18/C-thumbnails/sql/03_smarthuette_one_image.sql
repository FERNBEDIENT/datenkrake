-- SmartHütte: every thumbnail it has is the same image (one phash)
-- DuckDB, open data/csv-2026-10-18/datenkrake.duckdb read-only.
create temp view f as
select v.id, v.channel_id, c.title as ch, v.title, v.published_at, v.is_short,
       (d->>'$.faces')::int faces, (d->>'$.biggestFaceFrac')::double bff,
       (d->>'$.brightness')::double br, (d->>'$.saturation')::double sat,
       (d->>'$.colorfulness')::double col, (d->>'$.warmRatio')::double warm,
       (d->>'$.textWords')::int tw, (d->>'$.textCoverage')::double tc,
       d->>'$.avgHex' hex, (d->>'$.width')::int w,
       (d->'$.dominant'->0->>'$.frac')::double dom1, d->'$.dominant'->0->>'$.hex' dom1hex,
       t.source_phash
from (select video_id, source_phash, data d from thumbnail_features) t
join videos v on v.id = t.video_id join channels c on c.id = v.channel_id;

select ch, count(*) as videos_with_features, count(distinct source_phash) as distinct_current_phash,
       min(published_at)::date as first_upload, max(published_at)::date as last_upload,
       round(avg(sat), 3) as saturation, sum(faces) as faces
from f where ch = 'SmartHütte' group by 1;
-- all thumbnails ever seen for the channel, any size
select count(distinct t.video_id) as videos, count(distinct t.phash) as distinct_phash, count(*) as thumbnail_rows
from thumbnails t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where c.title = 'SmartHütte';
select count(*) as all_videos, count(*) filter (where is_short) as shorts
from videos v join channels c on c.id = v.channel_id where c.title = 'SmartHütte';
-- for comparison: other channels where one current phash covers the most videos
select ch, source_phash, count(*) as n, count(distinct title) as distinct_titles
from f where not is_short group by 1, 2 order by n desc limit 5;
-- the second phash in the thumbnails table: distance to the main one (a re-encode, not a new image)
select t.phash, t.width, count(*) as n, bit_count(xor(('0x' || t.phash)::UBIGINT, ('0x' || '3c3c3c24243c3c3c')::UBIGINT)) as hd_to_main
from thumbnails t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
where c.title = 'SmartHütte' group by all;
