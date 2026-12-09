-- M059: description edits after upload
create temp table d as select video_id, description, first_seen_at, row_number() over (partition by video_id order by first_seen_at, id) rn from video_descriptions;
create temp table t as select v.id, v.channel_id, v.is_short, v.published_at, v.first_seen_at vfs, count(d.video_id) nd,
  min(d.first_seen_at) filter (where d.rn=2) t2, min(d.first_seen_at) filter (where d.rn=1) t1,
  max(case when d.rn=1 then d.description end) d1, max(case when d.rn=2 then d.description end) d2
from videos v left join d on d.video_id=v.id where v.published_at >= '2026-05-29' group by 1,2,3,4,5;
select is_short, count(*) n, count(*) filter (where nd>=1) with_desc, count(*) filter (where nd>=2) edited, round(100*count(*) filter (where nd>=2)/count(*),1) pct from t group by 1;
select round(median(epoch(t2-published_at))/3600,1) med_h, count(*) n, count(*) filter (where t2 < published_at) before_pub from t where not is_short and nd>=2;
select round(median(epoch(t2-published_at))/3600,1) med_h_after_pub_only from t where not is_short and nd>=2 and t2>=published_at;
-- link added: count of 'http' increases
select round(100*avg((length(d2)-length(replace(d2,'http','')) > length(d1)-length(replace(d1,'http','')))::int),1) pct_add_link from t where not is_short and nd>=2;
select c.title, count(*) n, count(*) filter (where nd>=2) e, round(100*count(*) filter (where nd>=2)/count(*),0) pct from t join channels c on c.id=t.channel_id where not is_short group by 1 having count(*)>=10 order by pct desc;
-- first_seen of video vs published: scheduled before release?
select count(*) filter (where vfs < published_at) seen_before_pub, count(*) from t where not is_short;
;
select count(*) filter (where regexp_replace(d1,'\s','','g')=regexp_replace(d2,'\s','','g')) ws_only, count(*) filter (where abs(length(d2)-length(d1))<=5) tiny, count(*) n,
 round(median(abs(length(d2)-length(d1))),0) med_abs_len_change from t where not is_short and nd>=2;
select round(100*count(*) filter (where nd>=2 and channel_id<>'UCOyx07uWVpEgQClNRz2x-gA' and (t2>=published_at))/count(*) filter (where channel_id<>'UCOyx07uWVpEgQClNRz2x-gA' and nd>=1),1) pct_after_pub_exAA from t where not is_short;
