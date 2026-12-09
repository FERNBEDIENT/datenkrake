-- Longest word in the transcripts. (a) without hyphens or digits, from our tokenisation of transcript_segments,
-- (b) longest token analysis_video lists in longestWords (keeps hyphenated chains).
with tok as (
  select s.video_id, s.start_s, s.text,
         unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+')) as w
  from transcript_segments s)
select length(w) as len, w, video_id, round(start_s) as at_s, text
from tok where not regexp_matches(w, '[0-9]') order by len desc limit 5;

select a.video_id, c.title as channel, v.title, t.is_generated,
       a.data->>'$.longestWords[0].word' as word, (a.data->>'$.longestWords[0].len')::int as len
from analysis_video a join videos v on v.id = a.video_id join channels c on c.id = v.channel_id join transcripts t on t.video_id = a.video_id
order by len desc nulls last limit 3;

select v.id, c.title as channel, v.title, t.is_generated from videos v join channels c on c.id = v.channel_id
join transcripts t on t.video_id = v.id where v.id in ('aOVxZRGzab8');
