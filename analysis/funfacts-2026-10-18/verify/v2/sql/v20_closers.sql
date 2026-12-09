create temp table cl as select v.id, v.channel_id, lower(trim(a.data->>'$.closer')) cl, (a.data->>'$.tokenCount')::int tk from analysis_video a join videos v on v.id=a.video_id where not v.is_short;
create temp table lw as select *, regexp_extract(regexp_replace(cl, '[^a-zäöüß ]+', ' ', 'g'), '(\S+)\s*$', 1) lastw from cl where tk>=300;
select count(*) from lw;
select lastw, count(*) n, round(100.0*count(*)/(select count(*) from lw),1) pct, count(distinct channel_id) ch from lw group by 1 order by 2 desc limit 8;
-- ciao anywhere in closer vs tschüss anywhere
select sum(regexp_matches(cl,'\bciao\b')::int) ciao_any, sum(regexp_matches(cl,'tschüss|tschüs')::int) tsch_any from lw;
-- channel concentration of ciao
select c.title, count(*) n from lw join channels c on c.id=lw.channel_id where lastw='ciao' group by 1 order by 2 desc limit 6;
select c.title, count(*) n, sum((lastw='tschüss')::int) ts, sum((lastw='ciao')::int) ci from lw join channels c on c.id=lw.channel_id where c.title in ('Daniel Klozbücher / IT-ION GmbH','Techpool') group by 1;
-- channels where ciao is majority vs tschüss majority
select sum((ci>ts)::int) ciao_ch, sum((ts>ci)::int) ts_ch from (select channel_id, sum((lastw='ciao')::int) ci, sum((lastw='tschüss')::int) ts from lw group by 1 having count(*)>=20);
-- anywhere in the closer, per channel majority (channels with >= 20 videos)
select sum((ci>ts)::int) ciao_ch, sum((ts>ci)::int) ts_ch, sum(ci) ci, sum(ts) ts from (select channel_id, sum(regexp_matches(cl,'\bciao\b')::int) ci, sum(regexp_matches(cl,'tschüss|tschüs')::int) ts from lw group by 1 having count(*)>=20);
