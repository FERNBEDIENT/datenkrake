-- D033 speaking rate per channel, long-form, two measures: analysis paceStats.meanWpm and own words / caption span
select json_keys(data) from analysis_video limit 1;
with a as (select c.title ch, v.id, (a.data->>'$.wordsPerMinute')::double wpm, (a.data->'$.paceStats'->>'$.meanWpm')::double mwpm, (a.data->>'$.tokenCount')::double tok, v.duration_s
  from analysis_video a join videos v on v.id=a.video_id join channels c on c.id=v.channel_id where not v.is_short)
select ch, count(*) n, median(wpm) med_wpm, median(mwpm) med_pace, median(tok/(duration_s/60.0)) med_tok_per_dur_min from a group by 1 having count(*)>=20 order by med_wpm desc
