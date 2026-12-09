-- J156: average comment length per channel from analysis_comments_video, weighted by commentCount
with a as (select v.channel_id, (a.data->>'$.avgLength')::DOUBLE al, (a.data->>'$.commentCount')::INT n, a.generated_at g from analysis_comments_video a join videos v on v.id=a.video_id)
select c.title, count(*) vids, sum(n) n_comments, round(sum(al*n)/sum(n),1) w_avg, round(median(al),1) med_video, min(g)::DATE g0, max(g)::DATE g1 from a join channels c on c.id=a.channel_id group by 1 having sum(n)>=1000 order by w_avg desc;
-- distribution of avgLength to judge unit (words vs chars)
select min((data->>'$.avgLength')::DOUBLE), median((data->>'$.avgLength')::DOUBLE), max((data->>'$.avgLength')::DOUBLE) from analysis_comments_video;
