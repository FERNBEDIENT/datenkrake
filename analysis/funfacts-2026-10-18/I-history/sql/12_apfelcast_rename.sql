-- Daniel Klozbücher / IT-ION GmbH: the old channel name in titles, uploads per year.
select handle, title from channels where id='UCGzvjCcqc9U6KkmgNx9t6VA';
select id, published_at, title from videos where channel_id='UCGzvjCcqc9U6KkmgNx9t6VA' and regexp_matches(title,'(?i)apfelcast') order by published_at;
select year(published_at) y, count(*) n from videos where channel_id='UCGzvjCcqc9U6KkmgNx9t6VA' group by 1 order by 1
