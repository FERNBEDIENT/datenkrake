-- How many long-form videos contain the channel's own name in the transcript (spaces removed before matching,
-- so "alles automatisch" and "allesautomatisch" both count). Only channels whose names are not ordinary words
-- that come up in normal speech, ASR spellings checked by hand.
with names(title, pat) as (values
  ('Alles Automatisch', 'allesautomatisch'), ('Stecker Checker', 'steckerchecker'), ('SmartHütte', 'smarthütte'),
  ('Smartzeug', 'smartzeug'), ('SmartHomeFox', 'smarthomefox'), ('simon42', 'simon42'),
  ('appgefahren', 'appgefahren|abgefahren'), ('Techpool', 'techpool'), ('WeLoveTech', 'welovetech'),
  ('Tristans Smartes Heim', 'smartesheim'), ('Spiel und Zeug', 'spielundzeug')),
txt as (
  select v.id, v.channel_id, regexp_replace(lower(string_agg(s.text, ' ')), '[^a-zäöüß0-9]', '', 'g') as t
  from transcript_segments s join videos v on v.id = s.video_id where not v.is_short group by 1, 2)
select n.title as channel, count(*) as long_videos,
       count(*) filter (where regexp_matches(t, n.pat)) as videos_with_own_name,
       round(100.0 * count(*) filter (where regexp_matches(t, n.pat)) / count(*), 1) as pct,
       sum(len(regexp_extract_all(t, n.pat))) as mentions
from txt join channels c on c.id = txt.channel_id join names n on n.title = c.title
group by 1 order by pct desc;
