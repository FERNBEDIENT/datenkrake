-- D081 total transcript hours
select sum(v.duration_s)/3600.0 h_dur, count(*) n, count(v.duration_s) nd from transcripts t join videos v on v.id=t.video_id where not t.no_transcript;
select sum(mx)/3600.0 h_seg, count(*) from (select max(start_s+duration_s) mx from transcript_segments group by video_id);
select sum((data->>'$.tokenCount')::bigint) from analysis_video
