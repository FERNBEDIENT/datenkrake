-- D135: openers starting with Hallo; most repeated caption line
select a.data->>'$.opener' op from analysis_video a limit 3;
create temp table o as select v.id, v.channel_id, lower(a.data->>'$.opener') op, (a.data->>'$.tokenCount')::int tok from analysis_video a join videos v on v.id=a.video_id where not v.is_short;
select count(*) n, count(*) filter (where op like 'hallo%') hallo, round(100*avg((op like 'hallo%')::int),1) pct from o where tok>=300;
select count(*) filter (where regexp_matches(op, '^\W*hallo')) h2 from o where tok>=300;
-- per channel share (how many channels drive it)
select count(*) nch, count(*) filter (where p>=0.5) ch_majority from (select channel_id, avg((op like 'hallo%')::int) p from o where tok>=300 group by 1 having count(*)>=20);
create temp table seg as select ts.video_id, lower(trim(ts.text)) t from transcript_segments ts;
select count(distinct s.video_id) vids, count(distinct v.channel_id) ch from seg s join videos v on v.id=s.video_id where t='hallo und herzlich willkommen zu einem';
select t, count(distinct video_id) n from seg group by 1 order by 2 desc limit 6;
;
select count(*) filter (where regexp_matches(op, '^(\[?\w+\]? ){0,2}hallo')) h_first3, count(*) filter (where regexp_matches(op, '^(\S+ ){0,4}hallo')) h_first5 from o where tok>=300;
select count(*) filter (where op like 'hallo%') from o where tok>=300 and channel_id='UCvU3GpIlqhoO64SKM53LEYw';
