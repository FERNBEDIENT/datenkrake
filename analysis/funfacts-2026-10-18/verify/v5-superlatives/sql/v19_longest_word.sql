-- letters-only tokens (\pL is Unicode-aware, unlike \w in RE2, so umlauts and ß stay inside words)
with s as (select video_id, start_s, text from transcript_segments where regexp_matches(text, '\pL{36,}')),
w as (select video_id, start_s, unnest(regexp_extract_all(text, '\pL{36,}')) word from s)
select w.video_id, c.title ch, t.is_generated, lower(word) word, length(word) len, start_s, count(*) over (partition by lower(word)) n_occ
from w join videos v on v.id=w.video_id join channels c on c.id=v.channel_id join transcripts t on t.video_id=w.video_id
order by len desc limit 12
;
-- hyphen chains: letters joined by hyphens
with s as (select video_id, text from transcript_segments where regexp_matches(text, '[\pL-]{55,}')),
w as (select video_id, unnest(regexp_extract_all(text, '\pL+(?:-\pL+)+')) word from s)
select w.video_id, c.title ch, t.is_generated, word, length(word) len from w join videos v on v.id=w.video_id join channels c on c.id=v.channel_id join transcripts t on t.video_id=w.video_id order by len desc limit 4
