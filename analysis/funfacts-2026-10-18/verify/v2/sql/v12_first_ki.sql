select v.published_at, v.id, c.title ch, v.title, s.start_s, s.text from transcript_segments s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id
 where regexp_matches(s.text, '\bKI\b') order by v.published_at limit 8;
select v.published_at, v.id, c.title ch, v.title from videos v join channels c on c.id=v.channel_id where regexp_matches(v.title, '\b(KI|ki|Ki)\b') order by 1 limit 4;
select v.published_at, v.id, v.title, t.title from video_titles t join videos v on v.id=t.video_id where regexp_matches(t.title, '(?i)\bKI\b') order by 1 limit 3;
-- 'k i' / 'k.i.' variants before 2016
select v.published_at, v.id, s.text from transcript_segments s join videos v on v.id=s.video_id where v.published_at<'2016-01-01' and regexp_matches(lower(s.text), '\bk\.?\s?i\.?\b|künstliche intelligenz') order by 1 limit 5;
