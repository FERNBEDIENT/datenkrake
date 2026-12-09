-- Per-channel palette of long-form thumbnails (n >= 30): brightness, saturation, warmRatio, mean avgHex; and per year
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

create temp table px as
select *, ('0x' || substr(hex, 2, 2))::int as r, ('0x' || substr(hex, 4, 2))::int as g, ('0x' || substr(hex, 6, 2))::int as b
from f where not is_short;
select ch, count(*) as n, round(avg(br), 3) as brightness, round(avg(sat), 3) as saturation,
       round(avg(col), 3) as colorfulness, round(avg(warm), 3) as warm_ratio,
       printf('#%02x%02x%02x', avg(r)::int, avg(g)::int, avg(b)::int) as mean_avg_hex
from px group by 1 having count(*) >= 30 order by brightness;
-- per channel and year, cells with n >= 10 (figure data)
select ch, extract(year from published_at)::int as yr, count(*) as n, round(avg(br), 3) as brightness,
       round(avg(warm), 3) as warm_ratio, printf('#%02x%02x%02x', avg(r)::int, avg(g)::int, avg(b)::int) as mean_avg_hex
from px where ch in ('Smart-Live', 'verdrahtet') group by all having count(*) >= 10 order by 1, 2;
