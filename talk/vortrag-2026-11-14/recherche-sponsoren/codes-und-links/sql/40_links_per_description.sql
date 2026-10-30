-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/40_links_per_description.sql
-- Links (http/https) per current description, 39 kiosk channels.
create temp table cur as
select v.id, v.key, ch.title ch_title, v.title, v.short, year(v.pub_local) yr,
       arg_max(d.description, d.last_seen_at) descr
from video_descriptions d join v on v.id = d.video_id join ch on ch.key = v.key group by all;
create temp table cl as
select *, len(regexp_extract_all(descr, 'https?://[^\s<>"'')\]]+')) n_links, length(descr) n_chars from cur;
-- overall
select short, count(*) videos, median(n_links) med_links, round(avg(n_links),1) avg_links, sum(n_links) total_links,
       count(*) filter (where n_links = 0) no_link from cl group by 1 order by 1;
-- per channel, long videos only, channels with 20+ long videos
select ch_title, count(*) long_videos, median(n_links) med_links, max(n_links) max_links, median(n_chars) med_chars
from cl where not short group by 1 having count(*) >= 20 order by med_links desc;
-- record descriptions
select ch_title, id, title, n_links, n_chars from cl order by n_links desc limit 5;
-- by year, long videos
select yr, count(*) n, median(n_links) med_links, round(avg(n_links),1) avg_links from cl where not short and yr >= 2015 group by 1 order by 1;
