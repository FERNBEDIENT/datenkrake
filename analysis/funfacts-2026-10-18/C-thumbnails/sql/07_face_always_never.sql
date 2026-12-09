-- Share of long-form thumbnails with at least one detected face, per channel (n >= 30)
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

select ch, count(*) as n, sum((faces > 0)::int) as with_face, round(avg((faces > 0)::int), 3) as face_share,
       round(avg((faces >= 2)::int), 3) as two_plus_share, round(avg(w)) as avg_width
from f where not is_short group by 1 having count(*) >= 30 order by face_share desc;
select count(*) as n, round(avg((faces > 0)::int), 3) as face_share, round(avg((faces >= 2)::int), 3) as two_plus_share
from f;
