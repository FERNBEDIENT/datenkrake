-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/01_recheck_coverage.sql
-- Are descriptions re-checked after the first fetch? last_seen_at of the newest version per video.
with x as (select d.video_id, max(d.last_seen_at) last_seen, min(d.first_seen_at) first_seen, count(*) n
           from video_descriptions d join v on v.id=d.video_id group by 1)
select date_trunc('week', last_seen) wk, count(*) videos, count(*) filter (where n>1) multi from x group by 1 order by 1;
-- videos with description vs all videos of the 39, per short flag
select v.short, count(*) videos, count(d.video_id) with_descr
from v left join (select distinct video_id from video_descriptions) d on d.video_id=v.id group by 1;
-- gap between versions: time from first version's first_seen to second version's first_seen, and vs publish
with r as (select d.*, row_number() over (partition by d.video_id order by d.first_seen_at) rn from video_descriptions d join v on v.id=d.video_id)
select count(*) second_versions,
       median(date_diff('hour', v.published_at, r.first_seen_at)) med_h_after_publish,
       count(*) filter (where r.first_seen_at < v.published_at + interval 1 day) within_1d_of_publish,
       count(*) filter (where r.first_seen_at < v.published_at + interval 7 day) within_7d,
       count(*) filter (where v.published_at >= timestamp '2026-05-29') published_after_collection_start
from r join v on v.id=r.video_id where r.rn=2;
