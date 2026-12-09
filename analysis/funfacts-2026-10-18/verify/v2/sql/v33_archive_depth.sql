select count(*) filter (where published_at < '2026-05-25 20:06:11') archive, count(*) total, round(100.0*count(*) filter (where published_at < '2026-05-25 20:06:11')/count(*),1) pct from videos;
select id, title, published_at from videos order by published_at limit 2;
