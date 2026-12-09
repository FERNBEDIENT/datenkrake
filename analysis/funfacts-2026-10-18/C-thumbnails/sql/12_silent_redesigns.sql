-- Thumbnail changes outside A/B tests: successive thumbnails of one video, same stored size, Hamming >= 18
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

create temp table tp as
select t.*, lag(width) over w as prev_w, lag(first_seen_at) over w as prev_seen,
       bit_count(xor(('0x' || phash)::UBIGINT, ('0x' || lag(phash) over w)::UBIGINT)) as hd
from thumbnails t window w as (partition by video_id order by first_seen_at, id);
create temp table ab as
select video_id from video_variants group by 1 having count(distinct thumbnail_id) >= 2
union select video_id from thumbnails where custom_slot is not null;
-- Hamming distribution of successive thumbnails, by size change (same-size = no resolution re-serving)
select prev_w = width as same_size, (tp.video_id in (select video_id from ab)) as is_ab_video, v.is_short,
       count(*) as transitions, count(distinct tp.video_id) as videos, count(*) filter (where hd >= 18) as hd_ge_18,
       median(hd) as median_hd
from tp join videos v on v.id = tp.video_id where hd is not null group by all order by all;
-- the clean silent redesigns: long-form, same size, hd >= 18, no A/B
select tp.video_id, c.title as ch, v.title, v.published_at::date as published, tp.prev_seen, tp.first_seen_at as new_thumb_seen, tp.width, hd
from tp join videos v on v.id = tp.video_id join channels c on c.id = v.channel_id
where prev_w = width and hd >= 18 and not v.is_short and tp.video_id not in (select video_id from ab)
order by c.title, tp.first_seen_at;
select count(distinct tp.video_id) filter (where c.title = 'Smart Dome') as smart_dome, count(distinct tp.video_id) as total
from tp join videos v on v.id = tp.video_id join channels c on c.id = v.channel_id
where prev_w = width and hd >= 18 and not v.is_short and tp.video_id not in (select video_id from ab);
select count(*) as videos_with_thumb_ab from ab;
