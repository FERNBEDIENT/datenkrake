-- Near-identical thumbnails across two different channels (long-form, Hamming <= 2 on the 64-bit phash) are joint shows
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


-- low-structure hashes (fewer than 4 distinct row bytes, e.g. letterbox or plain frames) are dropped
create temp table lf as
select id, channel_id, ch, title, published_at, ('0x' || source_phash)::UBIGINT as h
from f
where not is_short
  and (select count(distinct substr(source_phash, 2*i + 1, 2)) from range(8) r(i)) >= 4;
create temp table pairs as
select a.id as id_a, b.id as id_b, a.ch as ch_a, b.ch as ch_b, a.title as title_a, b.title as title_b,
       a.published_at::date as day_a, b.published_at::date as day_b, bit_count(xor(a.h, b.h)) as hd
from lf a join lf b on a.id < b.id and a.channel_id <> b.channel_id
where bit_count(xor(a.h, b.h)) <= 2;
select hd, count(*) as pairs from pairs group by 1 order by 1;
-- a pair is a joint format when either title names a podcast, a numbered talk episode or the community showcase
select regexp_matches(title_a || ' ' || title_b, '(?i)podcast|techtumult|squad|episode|showcase|community vorstellung|youtuber aus der|^#\d+|#\d+ -') as joint_format,
       count(*) as pairs
from pairs group by 1;
select hd, ch_a, title_a, ch_b, title_b from pairs
where not regexp_matches(title_a || ' ' || title_b, '(?i)podcast|techtumult|squad|episode|showcase|community vorstellung|youtuber aus der|^#\d+|#\d+ -');
-- the two community showcase days
select published_at::date as day, count(distinct channel_id) as channels, count(distinct source_phash) as distinct_thumbs,
       string_agg(ch, ' | ' order by ch) as channel_list
from f
where published_at::date in ('2023-07-30', '2024-09-09')
  and (title ilike '%showcase%' or title ilike '%community vorstellung%' or title ilike '%youtuber aus der deutschsprachigen%')
group by 1 order by 1;
