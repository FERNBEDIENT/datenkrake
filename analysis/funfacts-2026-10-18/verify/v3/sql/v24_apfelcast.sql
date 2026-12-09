-- I103: Daniel Klozbücher / IT-ION was apfelcast
select id, published_at, title from videos where channel_id='UCGzvjCcqc9U6KkmgNx9t6VA' order by published_at limit 3;
select id, published_at, title from videos where id='cTvtF4Hc80A';
select year(published_at) y, count(*) from videos where channel_id='UCGzvjCcqc9U6KkmgNx9t6VA' group by 1 order by 1;
select count(*), count(*) filter (where title ilike '%apfelcast%') apf, count(*) filter (where title ilike any ('%mac%','%iphone%','%apple%','%ipad%')) apple from videos where channel_id='UCGzvjCcqc9U6KkmgNx9t6VA' and published_at < '2025-06-22';
select count(*) filter (where title ilike any ('%mac%','%iphone%','%apple%','%ipad%')) apple, count(*) from videos where channel_id='UCGzvjCcqc9U6KkmgNx9t6VA' and published_at between '2020-01-01' and '2025-06-22';
select handle, description from channels where id='UCGzvjCcqc9U6KkmgNx9t6VA';
