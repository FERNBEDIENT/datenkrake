create temp table lv as select id, channel_id from videos where not is_short and published_at >= '2026-06-01' and published_at < '2026-10-03';
create temp table ov as select distinct a.video_id from video_titles a join video_titles b on a.video_id=b.video_id and a.id<b.id and b.first_seen_at < a.last_seen_at and b.last_seen_at > a.first_seen_at where a.video_id in (select id from lv);
create temp table mt as select video_id from video_titles where video_id in (select id from lv) group by 1 having count(*)>=2;
select (select count(*) from lv) n, (select count(*) from mt) multi_title, (select count(*) from ov) overlapping;
-- overlap with both seen >= 2 times
select count(distinct a.video_id) ovl2 from video_titles a join video_titles b on a.video_id=b.video_id and a.id<b.id and b.first_seen_at < a.last_seen_at and b.last_seen_at > a.first_seen_at where a.video_id in (select id from lv) and a.observation_n>=2 and b.observation_n>=2;
select c.title, count(*) n, count(ov.video_id) tested, count(mt.video_id) multi from lv left join ov on ov.video_id=lv.id left join mt on mt.video_id=lv.id join channels c on c.id=lv.channel_id group by 1 order by tested*1.0/n desc, n desc;
