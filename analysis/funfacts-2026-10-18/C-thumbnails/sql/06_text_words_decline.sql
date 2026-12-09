-- Words on long-form thumbnails per year: WeLoveTech and Smartzeug, plus the corpus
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

select ch, extract(year from published_at) as yr, count(*) as n, round(avg(tw), 1) as avg_text_words,
       round(avg((faces > 0)::int), 2) as face_share, round(avg(w)) as avg_width
from f where not is_short and ch in ('WeLoveTech', 'Smartzeug') and published_at >= '2018-01-01'
group by all order by 1, 2;
-- WeLoveTech: the twelve months before and after February 2025
select published_at >= '2025-02-01' as from_feb_2025, count(*) as n, round(avg(tw), 1) as avg_text_words,
       round(avg((faces > 0)::int), 3) as face_share
from f where not is_short and ch = 'WeLoveTech' and published_at between '2024-02-01' and '2026-01-31'
group by 1 order by 1;
-- corpus, long-form, per year
select extract(year from published_at) as yr, count(*) as n, round(avg(tw), 2) as avg_text_words
from f where not is_short and published_at >= '2016-01-01' group by 1 order by 1;
-- channel fixed-effect slope (words per year) is in 06_text_words_decline_fe.py
