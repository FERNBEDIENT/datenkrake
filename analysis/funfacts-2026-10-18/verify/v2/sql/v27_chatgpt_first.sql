select v.published_at, v.id, c.title, v.title from videos v join channels c on c.id=v.channel_id where regexp_matches(v.title, '(?i)chat\s?-?gpt') order by 1 limit 4;
select count(*) from videos where regexp_matches(title, '(?i)chat\s?-?gpt');
select v.published_at, v.id, t.title from video_titles t join videos v on v.id=t.video_id where regexp_matches(t.title, '(?i)chat\s?-?gpt') order by 1 limit 3;
-- first spoken ChatGPT
select v.published_at, v.id, s.text from transcript_segments s join videos v on v.id=s.video_id where regexp_matches(lower(s.text), 'chat ?gpt|chat gbt|tschet') order by 1 limit 3;
