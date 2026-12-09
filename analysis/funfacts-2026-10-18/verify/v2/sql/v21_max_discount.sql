-- highest "NN % Rabatt/off/sparen" in current descriptions (latest per video)
create temp table d as select video_id, arg_max(description, last_seen_at) ds from video_descriptions group by 1;
create temp table m as select d.video_id, unnest(regexp_extract_all(ds, '(\d{2})\s?%\s?(?:Rabatt|rabatt|off|OFF|Off|günstiger|sparen|Nachlass|Discount|discount)')) hit from d;
select hit, count(*) n, count(distinct v.channel_id) ch from m join videos v on v.id=m.video_id group by 1 order by try_cast(regexp_extract(hit,'\d+') as int) desc limit 10;
select c.title, v.id, v.published_at::date, regexp_extract(ds, '.{0,80}87\s?%.{0,60}') ctx from d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id where regexp_matches(ds, '87\s?%') order by 3;
select c.title, v.id, regexp_extract(ds, '.{0,80}9\d\s?%.{0,40}') ctx from d join videos v on v.id=d.video_id join channels c on c.id=v.channel_id where regexp_matches(ds, '9\d\s?%\s?(Rabatt|off|OFF|günstiger)') limit 10;
-- transcripts
select c.title, v.id, s.text from transcript_segments s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id where regexp_matches(lower(s.text),'87 ?(%|prozent)') and regexp_matches(lower(s.text||v.title),'internxt|rabatt|code') limit 10;
