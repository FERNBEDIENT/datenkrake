-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/41_own_link_domains.sql
-- Link domains that only one channel uses and that redirect to shops (creator-run short links).
-- Step 1: every domain in current descriptions with its channel count; step 2: the candidates.
create temp table cur as
select v.id, v.key, ch.title ch_title, v.short, arg_max(d.description, d.last_seen_at) descr
from video_descriptions d join v on v.id = d.video_id join ch on ch.key = v.key group by all;
create temp table links as
select id, key, ch_title, unnest(regexp_extract_all(descr, 'https?://[^\s<>"'')\]]+')) url from cur;
create temp table ld as
select *, regexp_replace(lower(regexp_extract(url, 'https?://([^/?#]+)', 1)), '^www\.', '') dom from links;
-- total links and the share through each candidate domain
select count(*) all_links, count(distinct id) descriptions from ld;
select dom, count(distinct key) channels, min(ch_title) channel, count(*) links, count(distinct id) descriptions
from ld
where dom in ('zeug.cool', 'spielundzeug.tv', 's.zeug.shop', 'jp-ho.me', 'go.simon42.com', 'go.smarthomeassistent.de',
              'haus-auto.com', 'amazon.flotomation.com')
group by 1 order by links desc;
-- haus-auto.com paths name the shop: /p/amz/, /p/con/, /p/rei/, /p/ali/
select regexp_extract(url, 'haus-auto\.com/p/([a-z]+)/', 1) shop, count(*) links
from ld where dom = 'haus-auto.com' group by 1 order by 2 desc;
-- example lines are checked by hand in the description text (see CANDIDATES.md)
