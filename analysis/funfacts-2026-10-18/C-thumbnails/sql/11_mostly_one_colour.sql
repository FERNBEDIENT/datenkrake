-- Thumbnails whose dominant colour covers more than half the image (dominant[0].frac > 0.5)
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

-- dominant[] is ordered by frac, largest first (checked: no row has dominant[1].frac > dominant[0].frac)
select count(*) filter (where (d->'$.dominant'->1->>'$.frac')::double > (d->'$.dominant'->0->>'$.frac')::double) as misordered
from (select data d from thumbnail_features);
select count(*) as n, count(*) filter (where dom1 > 0.5) as mono, round(avg((dom1 > 0.5)::int), 3) as mono_share from f;
select is_short, count(*) as n, count(*) filter (where dom1 > 0.5) as mono, round(avg((dom1 > 0.5)::int), 3) as mono_share,
       count(*) filter (where dom1 > 0.5 and greatest(('0x'||substr(dom1hex,2,2))::int, ('0x'||substr(dom1hex,4,2))::int, ('0x'||substr(dom1hex,6,2))::int) < 40) as mono_near_black
from f group by 1 order by 1;
select ch, count(*) filter (where dom1 > 0.5) as mono_long, count(*) as n_long, round(avg((dom1 > 0.5)::int), 3) as share
from f where not is_short group by 1 order by mono_long desc limit 5;
