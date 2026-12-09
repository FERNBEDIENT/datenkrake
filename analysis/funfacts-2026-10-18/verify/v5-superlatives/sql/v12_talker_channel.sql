-- per-channel median speaking pace, long-form only, >=500 tokens, >=180 s; two pace definitions
with x as (select v.channel_id, (a.data->>'$.paceStats.meanWpm')::double mw, 60.0*(a.data->>'$.tokenCount')::int/v.duration_s wd
  from analysis_video a join videos v on v.id=a.video_id where not v.is_short and v.duration_s >= 180 and (a.data->>'$.tokenCount')::int >= 500)
select c.title, count(*) n, round(median(mw),1) med_meanwpm, round(median(wd),1) med_words_per_runtime_min from x join channels c on c.id=x.channel_id group by 1 having count(*)>=20 order by med_meanwpm desc
