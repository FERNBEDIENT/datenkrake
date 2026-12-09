-- Exact phash duplicates are mostly Shorts whose hash only sees the pillarbox (black side bars)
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

-- videos whose current thumbnail phash is shared with at least one other video
select count(*) as videos_in_dup_groups, count(distinct source_phash) as groups,
       count(*) filter (where is_short) as shorts, round(avg(is_short::int), 3) as short_share
from f where source_phash in (select source_phash from f group by 1 having count(*) > 1);
-- hash with nothing in the outer two columns of the 8x8 grid (mask C3 per row = 0): a centred vertical stripe
select is_short, w, count(*) as n,
       count(*) filter (where (('0x' || source_phash)::UBIGINT & '0xC3C3C3C3C3C3C3C3'::UBIGINT) = 0) as stripe_hash,
       round(avg(((('0x' || source_phash)::UBIGINT & '0xC3C3C3C3C3C3C3C3'::UBIGINT) = 0)::int), 3) as stripe_share
from f group by all having count(*) > 100 order by all;
-- the single most common hash: 1818181818181818
select source_phash, count(*) as videos, count(distinct channel_id) as channels,
       count(*) filter (where is_short) as shorts
from f where source_phash = '1818181818181818' group by 1;
