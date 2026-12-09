-- Median words per minute per channel, long-form, >= 300 tokens and >= 120 s of transcript, channels with >= 20 such videos.
-- Second angle: median over videos of the median per-minute token count (tokensPerMinute), minutes with >= 30 words only,
-- which ignores silent stretches (screencasts, b-roll).
with base as (
  select a.video_id, v.channel_id, (a.data->>'$.wordsPerMinute')::double as wpm, a.data->'$.tokensPerMinute' as tpm
  from analysis_video a join videos v on v.id = a.video_id
  where not v.is_short and (a.data->>'$.tokenCount')::int >= 300 and (a.data->>'$.durationSeconds')::double >= 120),
spoken as (
  select video_id, median(x) as spoken_wpm
  from (select video_id, unnest(from_json(tpm, '["INTEGER"]')) as x from base) where x >= 30 group by 1)
select c.title as channel, count(*) as videos, round(median(b.wpm), 1) as median_wpm,
       round(median(s.spoken_wpm), 1) as median_spoken_minute_wpm
from base b left join spoken s using (video_id) join channels c on c.id = b.channel_id
group by 1 having count(*) >= 20 order by median_wpm desc;

-- single fastest videos (long-form, transcript >= 5 min), and fastest overall incl. Shorts
select a.video_id, c.title as channel, v.title, v.is_short, round((a.data->>'$.wordsPerMinute')::double, 1) as wpm,
       (a.data->>'$.tokenCount')::int as tokens, round((a.data->>'$.durationSeconds')::double) as transcript_s, t.is_generated
from analysis_video a join videos v on v.id = a.video_id join channels c on c.id = v.channel_id join transcripts t on t.video_id = a.video_id
where (not v.is_short and (a.data->>'$.durationSeconds')::double >= 300) or v.is_short
qualify row_number() over (partition by v.is_short order by (a.data->>'$.wordsPerMinute')::double desc) <= 3
order by v.is_short, wpm desc;
