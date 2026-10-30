-- .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/02_edit_window_new_videos.sql
-- For videos published after collection started (2026-05-29): was the first description seen
-- within a day of publishing, and how long did we keep looking (last_seen - published)?
with x as (
  select v.id, v.key, v.short, v.published_at, min(d.first_seen_at) first_seen, max(d.last_seen_at) last_seen, count(*) n
  from v join video_descriptions d on d.video_id = v.id
  where v.published_at >= timestamp '2026-05-29' and v.published_at < (select ts from snap) - interval 14 day
  group by all)
select short, count(*) videos,
       count(*) filter (where first_seen < published_at + interval 1 day) first_within_1d,
       count(*) filter (where first_seen < published_at + interval 1 day and last_seen >= published_at + interval 7 day) watched_7d,
       count(*) filter (where first_seen < published_at + interval 1 day and last_seen >= published_at + interval 14 day) watched_14d,
       median(date_diff('hour', published_at, last_seen)) med_watch_h,
       count(*) filter (where n > 1) edited,
       count(*) filter (where n > 1 and first_seen < published_at + interval 1 day and last_seen >= published_at + interval 7 day) edited_in_watched7
from x group by 1 order by 1;
