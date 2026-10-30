-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/61_link_in_description_by_channel.sql
-- Robustness for "more and more videos point to the description": the same phrase as in
-- 60_spoken_links_codes.sql, long videos with a transcript, per channel and period
-- (2019-2021 vs 2024-2026), only channels with 10+ transcribed long videos in both periods.
create temp table seg as
select t.video_id, lower(t.text || ' ' || coalesce(lead(t.text) over (partition by t.video_id order by t.idx), '')) tx
from transcript_segments t join v on v.id = t.video_id and not v.short;
create temp table said as
select distinct video_id from seg
where regexp_matches(tx, '(in der|in die|unten in der|in meiner) (video)?beschreibung|(unten|darunter|hier) verlinkt|beschreibung verlinkt|link (ist )?(unten|in der beschreibung)');
create temp table tvl as
select v.id, v.key, ch.title, year(v.pub_local) yr, (s.video_id is not null) said,
       case when year(v.pub_local) between 2019 and 2021 then 'a_2019_21' when year(v.pub_local) between 2024 and 2026 then 'b_2024_26' end per
from v join ch on ch.key = v.key left join said s on s.video_id = v.id
where not v.short and v.id in (select distinct video_id from transcript_segments);
create temp table pc as
select title, per, count(*) n, avg(said::int) shr from tvl where per is not null group by 1, 2;
create temp table both_ as
select a.title, a.n n_a, round(a.shr, 3) share_a, b.n n_b, round(b.shr, 3) share_b
from pc a join pc b on a.title = b.title and a.per = 'a_2019_21' and b.per = 'b_2024_26'
where a.n >= 10 and b.n >= 10;
select * from both_ order by share_b - share_a desc;
select count(*) channels, count(*) filter (where share_b > share_a) rose, count(*) filter (where share_b < share_a) fell,
       round(median(share_a), 3) med_a, round(median(share_b), 3) med_b from both_;
-- pooled over the same channels
select per, count(*) n, round(avg(said::int), 3) shr from tvl
where per is not null and title in (select title from both_) group by 1 order by 1;
-- transcript coverage of long videos per period (all 39)
select case when year(pub_local) between 2019 and 2021 then '2019-21' when year(pub_local) between 2024 and 2026 then '2024-26' else 'other' end per,
       count(*) long_videos, count(*) filter (where id in (select distinct video_id from transcript_segments)) with_transcript
from v where not short group by 1 order by 1;
