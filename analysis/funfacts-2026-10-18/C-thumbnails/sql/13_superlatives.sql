-- Superlatives over thumbnail_features and thumbnails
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

select 'most faces' as what, id, ch, title, faces::double as value from (select * from f order by faces desc limit 1)
union all select 'biggest face fraction', id, ch, title, bff from (select * from f order by bff desc limit 1)
union all select 'most text words', id, ch, title, tw from (select * from f order by tw desc limit 1)
union all select 'largest dominant colour share', id, ch, title, dom1 from (select * from f order by dom1 desc limit 1)
union all select 'brightest', id, ch, title, br from (select * from f order by br desc limit 1)
union all select 'darkest', id, ch, title, br from (select * from f order by br asc limit 1)
union all select 'most colourful', id, ch, title, col from (select * from f order by col desc limit 1)
union all select 'most saturated', id, ch, title, sat from (select * from f order by sat desc limit 1)
union all select 'warmest', id, ch, title, warm from (select * from f order by warm desc limit 1);
-- most reused current thumbnail with real structure: one phash, many videos
select f.source_phash, count(*) as videos, count(distinct f.title) as distinct_titles, min(f.ch) as ch,
       min(f.published_at)::date as first, max(f.published_at)::date as last, bool_and(v.was_livestream) as all_livestreams,
       arg_min(f.id, f.published_at) as first_video, count(*) filter (where f.title ilike 'Star Citizen%') as star_citizen_titles
from f join videos v on v.id = f.id where f.source_phash = '00fb1b1f1868e000' group by 1;
-- ties at the top of each superlative
select count(*) filter (where faces = (select max(faces) from f)) as ties_faces,
       count(*) filter (where col = (select max(col) from f)) as ties_colourful,
       count(*) filter (where bff = (select max(bff) from f)) as ties_bff,
       count(*) filter (where tw = (select max(tw) from f)) as ties_tw
from f;
select source_phash, count(*) as videos, count(distinct channel_id) as channels, max(is_short::int) as any_short
from f where not is_short group by 1 order by videos desc limit 3;
-- video with most distinct thumbnails seen
select t.video_id, c.title as ch, v.title, count(*) as thumbs, count(*) filter (where custom_slot is not null) as ab_slots
from thumbnails t join videos v on v.id = t.video_id join channels c on c.id = v.channel_id
group by all order by thumbs desc limit 3;
