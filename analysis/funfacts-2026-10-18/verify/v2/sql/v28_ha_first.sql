select v.published_at, v.id, c.title, v.title from videos v join channels c on c.id=v.channel_id where regexp_matches(v.title, '(?i)home[\s-]?assistant|hass\.io|hassio') order by 1 limit 4;
select v.published_at, v.id, t.title from video_titles t join videos v on v.id=t.video_id where regexp_matches(t.title, '(?i)home[\s-]?assistant|hassio|hass\.io') order by 1 limit 2;
select v.published_at, v.id, c.title, s.start_s, s.text from transcript_segments s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id where regexp_matches(lower(s.text), 'home\s?-?assistant|hassio|hass\.io') order by 1 limit 4;
select count(*) from videos where regexp_matches(title, '(?i)home[\s-]?assistant');
-- videos before 2020-08-31 that have transcripts, mentioning 'home' then 'assistent' (ASR variants)
select v.published_at, v.id, s.text from transcript_segments s join videos v on v.id=s.video_id where v.published_at<'2020-08-31' and regexp_matches(lower(s.text), 'home\s?-?assist|homeassist|hom assist') order by 1 limit 4;
select v.published_at, v.title from videos v where channel_id='UCd-TcFifNC20TrnEiESNumw' and title ilike '%erste mal home%';
