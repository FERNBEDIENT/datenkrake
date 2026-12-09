-- First spoken "KI" in the corpus, and what it referred to.
select c.title channel, v.id, v.published_at, v.title, t.start_s, t.text
from transcript_segments t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id
where regexp_matches(t.text, '(?i)\bki\b') order by v.published_at, t.start_s limit 5;
-- first title with KI
select c.title channel, v.id, v.published_at, v.title from videos v join channels c on c.id=v.channel_id
where regexp_matches(v.title, '\bKI\b') order by v.published_at limit 2
