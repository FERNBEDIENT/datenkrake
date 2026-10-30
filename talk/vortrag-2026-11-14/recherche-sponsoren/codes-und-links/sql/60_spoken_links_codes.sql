-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/60_spoken_links_codes.sql
-- What is said about links and codes. One scan of transcript_segments into a temp table
-- (segment joined with the next one, so phrases split across two segments are found).
create temp table seg as
select t.video_id, t.idx, t.start_s,
       lower(t.text || ' ' || coalesce(lead(t.text) over (partition by t.video_id order by t.idx), '')) tx
from transcript_segments t join v on v.id = t.video_id;
create temp table hit as
select * from seg where regexp_matches(tx, 'beschreibung|verlink|link|code|rabatt|gutschein|prozent|%');
create temp table tv as select distinct t.video_id from transcript_segments t join v on v.id = t.video_id;
-- videos with a transcript, by type
select v.short, count(*) videos_with_transcript from tv join v on v.id = tv.video_id group by 1 order by 1;
-- "Link(s) in der (Video)beschreibung / unten verlinkt / in der Beschreibung verlinkt"
select v.short, count(distinct h.video_id) videos,
       round(100.0 * count(distinct h.video_id) / (select count(*) from tv join v v2 on v2.id = tv.video_id where v2.short = v.short), 1) pct
from hit h join v on v.id = h.video_id
where regexp_matches(h.tx, '(in der|in die|unten in der|in meiner) (video)?beschreibung|(unten|darunter|hier) verlinkt|beschreibung verlinkt|link (ist )?(unten|in der beschreibung)')
group by 1 order by 1;
-- per year, long videos
select year(v.pub_local) yr, count(distinct h.video_id) videos_saying,
       (select count(*) from tv join v v2 on v2.id = tv.video_id where not v2.short and year(v2.pub_local) = year(v.pub_local)) videos_with_transcript
from hit h join v on v.id = h.video_id
where not v.short and regexp_matches(h.tx, '(in der|in die|unten in der|in meiner) (video)?beschreibung|(unten|darunter|hier) verlinkt|beschreibung verlinkt|link (ist )?(unten|in der beschreibung)')
group by all order by 1;
-- spoken code phrases
select count(distinct h.video_id) videos_code_spoken, count(distinct v.key) channels
from hit h join v on v.id = h.video_id
where regexp_matches(h.tx, 'rabattcode|rabatt-code|gutscheincode|mit (dem|meinem) code|code [a-z0-9]+ (bekommt|bekommst|spart|sparst|erhaltet|erhältst)');
-- spoken "<n> prozent rabatt": which n
select regexp_extract(tx, '(\d{1,2}) ?(%|prozent) (rabatt|sparen|günstiger)', 1)::int pct, count(distinct video_id) videos
from hit where regexp_matches(tx, '(\d{1,2}) ?(%|prozent) (rabatt|sparen|günstiger)')
group by 1 order by 2 desc limit 8;
