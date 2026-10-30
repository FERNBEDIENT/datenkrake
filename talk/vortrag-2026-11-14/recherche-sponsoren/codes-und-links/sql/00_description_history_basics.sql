-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/00_description_history_basics.sql
-- How many description versions per video, and when collection started.
select count(*) versions, count(distinct d.video_id) videos,
       count(distinct d.video_id) filter (where true) ,
       min(d.first_seen_at) first_seen_min, max(d.first_seen_at) first_seen_max,
       min(d.last_seen_at) last_seen_min, max(d.last_seen_at) last_seen_max
from video_descriptions d join v on v.id = d.video_id;
select n_versions, count(*) videos from (
  select d.video_id, count(*) n_versions from video_descriptions d join v on v.id=d.video_id group by 1) group by 1 order by 1;
-- first_seen_at of the first version per video, by month
select date_trunc('month', f) m, count(*) videos from (
  select d.video_id, min(d.first_seen_at) f from video_descriptions d join v on v.id=d.video_id group by 1) group by 1 order by 1;
-- videos with >1 version: when was the first version seen relative to publish
with x as (select d.video_id, count(*) n, min(d.first_seen_at) f from video_descriptions d join v on v.id=d.video_id group by 1 having count(*)>1)
select date_trunc('month', f) m, count(*) videos, sum(n) versions from x group by 1 order by 1;
