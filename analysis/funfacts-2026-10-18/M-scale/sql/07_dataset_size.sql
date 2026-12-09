-- Rows per source table (the 23 exported tables; helper tables excluded) and CSV bytes per file.
-- Run from the repo root (relative CSV path).
with r as (
  select table_name, estimated_size as n_rows from duckdb_tables()
  where table_name not in ('ad_segments','heatmap_markers','music_tracks','transcript_segments','video_stats_latest')),
b as (
  select regexp_extract(filename, '([a-z_]+)\.csv$', 1) as table_name, size as csv_bytes
  from read_blob('data/csv-2026-10-18/*.csv'))
select r.table_name, r.n_rows, b.csv_bytes,
       round(r.n_rows / sum(r.n_rows) over (), 3) as share_rows,
       round(b.csv_bytes / sum(b.csv_bytes) over (), 3) as share_bytes,
       sum(r.n_rows) over () as total_rows, sum(b.csv_bytes) over () as total_bytes
from r join b using (table_name) order by csv_bytes desc;
-- exact counts of the big ones (estimated_size is exact in this file, checked)
select (select count(*) from video_stats) as video_stats, (select count(*) from transcripts) as transcripts,
       (select count(*) from video_descriptions) as video_descriptions;
