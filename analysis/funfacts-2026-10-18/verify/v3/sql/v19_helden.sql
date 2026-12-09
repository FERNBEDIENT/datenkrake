-- E083: bit.ly/helden-bike in current descriptions
create temp table cur as select * from (select *, row_number() over (partition by video_id order by last_seen_at desc, id desc) rn from video_descriptions) where rn=1;
select c.title, count(*) n, min(v.published_at), max(v.published_at) from cur join videos v on v.id=cur.video_id join channels c on c.id=v.channel_id where cur.description ilike '%helden-bike%' group by 1;
select count(*) from cur join videos v on v.id=cur.video_id where v.channel_id='UC-5KmnMSdcO0w1ignxi4Ofw';
select count(*) any_version from (select distinct video_id from video_descriptions where description ilike '%helden-bike%');
-- most frequent sponsor in LLM subset
create temp table sp as select a.video_id, lower(trim(s.unnest)) sponsor from analysis_llm_video a, unnest(from_json(a.data->'$.description.sponsors','["VARCHAR"]')) s;
select sponsor, count(distinct video_id) n from sp group by 1 order by 2 desc limit 8;
select count(*) from analysis_llm_video a join videos v on v.id=a.video_id where v.channel_id='UC-5KmnMSdcO0w1ignxi4Ofw';
-- most frequent link domain/short link in current descriptions across channels, compare
select regexp_extract(description, '(bit\.ly/[A-Za-z0-9_-]+)') l, count(*) from cur where description like '%bit.ly/%' group by 1 order by 2 desc limit 5;
;
select count(distinct video_id) helden from sp where sponsor like '%helden%';
select count(distinct video_id) grashuepfer from sp where sponsor like '%grash%';
select count(distinct video_id) ecoflow from sp where sponsor like '%ecoflow%';
select count(distinct video_id) ugreen from sp where sponsor like '%ugreen%';
select count(distinct video_id) reolink from sp where sponsor like '%reolink%';
select count(distinct video_id) aqara from sp where sponsor like '%aqara%';
select count(distinct video_id) amazon from sp where sponsor like '%amazon%';
select c.title, count(distinct sp.video_id) from sp join videos v on v.id=sp.video_id join channels c on c.id=v.channel_id where sponsor like '%grash%' group by 1;
select c.title, count(*) from cur join videos v on v.id=cur.video_id join channels c on c.id=v.channel_id where description like '%bit.ly/2GdEwx6%' group by 1;
select substr(description, strpos(description,'bit.ly/2GdEwx6')-120, 160) ctx from cur where description like '%bit.ly/2GdEwx6%' limit 2;
select brand, videos_analyzed from analysis_llm_sponsor order by videos_analyzed desc limit 6;
