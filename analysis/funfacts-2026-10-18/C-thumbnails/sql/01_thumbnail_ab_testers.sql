-- Share of long-form uploads since 2026-05-25 that ran a thumbnail A/B test (custom_slot set), per channel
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

with lv as (
  select v.id, c.title as ch from videos v join channels c on c.id = v.channel_id
  where not v.is_short and v.published_at >= '2026-05-25'),
ab as (select distinct video_id from thumbnails where custom_slot is not null)
select ch, count(*) as n_long_since_0525, count(ab.video_id) as with_thumb_test,
       round(count(ab.video_id) / count(*), 3) as test_share
from lv left join ab on ab.video_id = lv.id
group by 1 having count(*) >= 8
order by test_share desc, n_long_since_0525 desc;
