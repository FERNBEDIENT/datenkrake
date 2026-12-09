-- K159: Intel and Reolink co-mention in transcripts
create temp table m as select video_id, max(regexp_matches(lower(text), '\bintel\b')::int) intel, max(regexp_matches(lower(text), 'reolink')::int) reo
 from transcript_segments where lower(text) like '%intel%' or lower(text) like '%reolink%' group by 1;
select sum(intel) intel, sum(reo) reolink, sum(intel*reo) both_ from m;
-- what are the both-videos
select v.id, c.title, v.title from m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id where intel=1 and reo=1;
-- expected co-mention under independence (13321 transcripts)
select sum(intel)*sum(reo)/13321.0 expected from m;
-- same channels? channels with both brands
select count(*) from (select v.channel_id from m join videos v on v.id=m.video_id group by 1 having sum(intel)>0 and sum(reo)>0);
