-- M168: words in usable transcripts, two counts (tokenCount from analysis_video, whitespace split of segments)
select count(*) n, sum((data->>'$.tokenCount')::BIGINT) tokens from analysis_video;
select count(*) segs, count(distinct video_id) vids, sum(len(regexp_split_to_array(trim(text), '\s+'))) words from transcript_segments;
select count(*) filter (where not no_transcript) usable, count(*) filter (where no_transcript) sentinels from transcripts;
