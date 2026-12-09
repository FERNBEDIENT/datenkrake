-- D080: jedoch / zudem / äh rates per channel (all transcript segments)
create temp table t as select c.title ch, v.id vid, lower(ts.text) x from transcript_segments ts join videos v on v.id=ts.video_id join channels c on c.id=v.channel_id;
create temp table r as select ch, count(distinct vid) vids, sum(len(regexp_split_to_array(trim(x), '\s+'))) w,
 sum(len(regexp_extract_all(x, '\bjedoch\b'))) jedoch, sum(len(regexp_extract_all(x, '\bzudem\b'))) zudem,
 sum(len(regexp_extract_all(x, '(^|[^a-zäöüß])(äh|ähm)([^a-zäöüß]|$)'))) aeh from t group by 1;
select ch, vids, w, jedoch, round(1000.0*jedoch/w,3) jed_pk, zudem, round(1000.0*zudem/w,3) zud_pk, aeh, round(1000.0*aeh/w,2) aeh_pk from r order by jed_pk desc limit 8;
select round(1000.0*sum(jedoch)/sum(w),3) rest_jedoch, round(1000.0*sum(zudem)/sum(w),3) rest_zudem from r where ch<>'Smart Home Nerd';
-- how many Smart Home Nerd transcripts are auto captions
select t.is_generated, count(*) from transcripts t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id where c.title='Smart Home Nerd' and not t.no_transcript group by 1;
-- channels with zero äh and their word counts
select ch, w, aeh from r where aeh <= 5 order by w desc;
;
select ch, w, aeh, round(1000.0*aeh/w,2) pk, round(w/nullif(aeh,0)) every_n from r order by pk desc;
