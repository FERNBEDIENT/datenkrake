-- Total spoken words in all usable transcripts. Two counts: our own tokenisation of transcript_segments
-- (lowercase, [sound tags] removed, split on non-letters/digits), and the sum of analysis_video tokenCount.
-- Comparison book: "Krieg und Frieden" (Tolstoi), commonly given as about 587 000 words (English Maude translation, 587 287).
with tok as (
  select unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) as w
  from transcript_segments s)
select count(*) filter (where w <> '') as words_tokenised,
       (select sum((data->>'$.tokenCount')::bigint) from analysis_video) as words_analysis_tokencount,
       (select count(distinct video_id) from transcript_segments) as videos,
       (select round(sum((data->>'$.durationSeconds')::double) / 3600) from analysis_video) as transcript_hours,
       round(count(*) filter (where w <> '') / 587287.0, 1) as war_and_peace_copies,
       (select count(*) from transcripts where not no_transcript and is_generated) as auto_caption_transcripts
from tok;
