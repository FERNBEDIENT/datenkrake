-- Shorts vs long-form thumbnails: faces, text, brightness, split by stored width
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

select is_short, count(*) as n, round(avg((faces > 0)::int), 3) as face_share, round(avg(tw), 2) as avg_text_words,
       round(avg(tc), 3) as text_coverage, round(avg((tw = 0)::int), 3) as no_text_share, round(avg(br), 3) as brightness
from f group by 1 order by 1;
select is_short, w, count(*) as n, round(avg((faces > 0)::int), 3) as face_share, round(avg(tw), 2) as avg_text_words,
       round(avg(tc), 3) as text_coverage, round(avg(br), 3) as brightness
from f group by all having count(*) > 100 order by all;
