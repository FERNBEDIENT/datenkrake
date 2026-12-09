-- Channels whose face share flipped at one upload: before/after the split date, long-form, plus the 1280 px subset (detector resolution held fixed)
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

create temp table sp as select * from (values
  ('Daniel Klozbücher / IT-ION GmbH', timestamp '2025-06-10'),
  ('WeLoveTech', timestamp '2025-02-10'),
  ('SmartHome yourself', timestamp '2020-03-08'),
  ('appgefahren', timestamp '2026-01-08'),
  ('Techpool', timestamp '2021-09-11')) t(ch, split);
-- split dates come from sql/02_face_switch_scan.py (largest jump in a 60-upload window)
select f.ch, f.published_at >= sp.split as is_after, count(*) as n,
       round(avg((faces > 0)::int), 3) as face_share,
       count(*) filter (where w = 1280) as n_1280,
       round(avg((faces > 0)::int) filter (where w = 1280), 3) as face_share_1280,
       round(avg(tw), 1) as avg_text_words,
       min(published_at)::date as first_upload, max(published_at)::date as last_upload
from f join sp using (ch) where not is_short
group by all order by 1, 2;
-- 12 months either side of the split, long-form
select f.ch, f.published_at >= sp.split as is_after, count(*) as n, round(avg((faces > 0)::int), 3) as face_share
from f join sp using (ch)
where not is_short and published_at between sp.split - interval 365 day and sp.split + interval 365 day
group by all order by 1, 2;
