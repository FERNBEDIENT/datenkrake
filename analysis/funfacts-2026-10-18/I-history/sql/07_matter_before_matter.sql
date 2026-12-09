-- Earliest titles naming Matter, and earliest transcript mentions of its predecessor name
-- ("Connected Home over IP" / "Project CHIP", renamed to Matter in May 2021).
select c.title channel, v.id, v.published_at, v.title from videos v join channels c on c.id=v.channel_id
where regexp_matches(v.title, '(?i)\bmatter\b') order by v.published_at limit 3;
select c.title channel, v.id, v.published_at, v.title, t.start_s, t.text
from transcript_segments t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id
where regexp_matches(t.text, '(?i)connected home over ip|project chip|projekt chip')
order by v.published_at, t.start_s limit 5;
-- earliest transcript hits for "matter": hits before May 2021 are the adjective (matt = dull) or English
select c.title channel, v.id, v.published_at, t.start_s, t.text
from transcript_segments t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id
where regexp_matches(t.text, '(?i)\bmatter\b') order by v.published_at, t.start_s limit 6;
select video_id, no_transcript from transcripts where video_id='uJhkq9wUrkE'
