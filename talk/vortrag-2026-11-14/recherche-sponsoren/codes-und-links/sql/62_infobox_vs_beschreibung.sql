-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/62_infobox_vs_beschreibung.sql
-- What do creators call the description box when they speak? "Infobox" vs "Beschreibung"
-- (incl. Videobeschreibung), long videos with a transcript, share of videos per year.
-- Also: any pointer to links below at all (Infobox, Beschreibung, "unten verlinkt", "Link unten").
create temp table seg as
select t.video_id, lower(t.text || ' ' || coalesce(lead(t.text) over (partition by t.video_id order by t.idx), '')) tx
from transcript_segments t join v on v.id = t.video_id and not v.short;
create temp table hit as
select * from seg where regexp_matches(tx, 'infobox|info-box|info box|beschreibung|verlinkt|link');
create temp table per_v as
select video_id,
  bool_or(regexp_matches(tx, 'info ?-?box')) infobox,
  bool_or(regexp_matches(tx, '(in der|in die|unten in der|in meiner|in unserer|in die video|in der video)\s?(video)?beschreibung')) beschreibung,
  bool_or(regexp_matches(tx, 'info ?-?box|(in der|in die|unten in der|in meiner|in unserer)\s?(video)?beschreibung|(unten|darunter|hier) verlinkt|beschreibung verlinkt|link (ist )?(unten|in der beschreibung)')) any_pointer
from hit group by 1;
create temp table tvl as
select v.id, v.key, year(v.pub_local) yr from v where not v.short and v.id in (select distinct video_id from transcript_segments);
select t.yr, count(*) transcribed,
       count(*) filter (where p.infobox) infobox, round(100.0 * count(*) filter (where p.infobox) / count(*), 1) pct_infobox,
       count(*) filter (where p.beschreibung) beschreibung, round(100.0 * count(*) filter (where p.beschreibung) / count(*), 1) pct_beschr,
       round(100.0 * count(*) filter (where p.any_pointer) / count(*), 1) pct_any
from tvl t left join per_v p on p.video_id = t.id where t.yr >= 2015 group by 1 order by 1;
-- channels that ever say "Infobox", and in which years
select ch.title, min(t.yr) first_yr, max(t.yr) last_yr, count(*) videos
from tvl t join per_v p on p.video_id = t.id join ch on ch.key = t.key where p.infobox group by 1 order by videos desc;
