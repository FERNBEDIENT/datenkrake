-- Words in all usable transcripts (analysis_video.tokenCount) and caption segments.
select count(*) as transcripts, sum((data->>'$.tokenCount')::BIGINT) as words from analysis_video;
select count(*) as segments, round(sum(duration_s)/3600.0) as caption_hours from transcript_segments;
-- hours of video behind the transcripts
select round(sum(duration_s)/3600.0) as transcribed_video_hours from videos v
where exists (select 1 from transcripts t where t.video_id = v.id and not coalesce(t.no_transcript, false));
-- reading time at 250 words per minute, in days
select round(sum((data->>'$.tokenCount')::BIGINT) / 250.0 / 1440, 1) as reading_days_at_250_wpm from analysis_video;
