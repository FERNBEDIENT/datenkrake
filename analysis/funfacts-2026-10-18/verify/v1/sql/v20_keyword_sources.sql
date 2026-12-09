-- K113: where do the keyword-map words come from (titles, descriptions, transcripts)
select count(*) filter (where title ilike '%unterseite%') t_unters, count(*) filter (where title ilike '%lieferumfang%') t_lief from videos;
select count(distinct video_id) filter (where description ilike '%unterseite%') d_unters, count(distinct video_id) filter (where description ilike '%wähle%') d_waehle, count(distinct video_id) filter (where description ilike '%weitermachen%') d_weiter from video_descriptions;
select count(distinct video_id) filter (where text ilike '%unterseite%') s_unters, count(distinct video_id) filter (where text ilike '%wähle%') s_waehle, count(distinct video_id) filter (where text ilike '%weitermachen%') s_weiter, count(distinct video_id) filter (where regexp_matches(text, '(^|[^A-Za-z])HA([^A-Za-z]|$)')) s_ha from transcript_segments;
-- K053 tag variants
select regexp_extract(text, '\[[Mm][Uu][Ss][Ii][Kk]\]') tag, count(distinct video_id) from transcript_segments where text ilike '%[musik]%' group by 1
