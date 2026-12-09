-- Global transcript_terms graph: most frequent capitalized terms (size = videos).
select x->>'$.label' term, (x->>'$.size')::INT videos
from analysis_network, unnest(from_json(data->'$.nodes','["JSON"]')) t(x)
where scope='transcript_terms' order by videos desc limit 5;

-- How many transcripts carry the [Musik] caption tag, and how many say "Musik" outside the tag.
SET memory_limit='3GB';
select count(distinct video_id) filter (where text like '%[Musik]%') videos_with_musik_tag,
       count(*) filter (where text like '%[Musik]%') segments_with_tag,
       count(distinct video_id) filter (where regexp_matches(text, '(^|[^\[A-Za-zÄÖÜäöü])Musik([^\]A-Za-zäöü]|$)')) videos_spoken_musik,
       count(distinct video_id) all_transcripts
from transcript_segments;

-- Which term is the most frequent node on each channel's transcript_terms map (the term is "central in the most channels")
with t as (select split_part(scope,':',2) cid, data from analysis_network where scope like 'transcript_terms:%'),
n as (select cid, x->>'$.label' term, (x->>'$.size')::INT videos from t, unnest(from_json(data->'$.nodes','["JSON"]')) u(x)),
top as (select cid, arg_max(term, videos) term from n group by cid)
select term, count(*) channels from top group by 1 order by 2 desc limit 5;
