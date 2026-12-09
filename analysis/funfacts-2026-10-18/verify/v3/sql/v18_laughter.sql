-- D079: [Gelächter] tags, case-insensitive
create temp table l as select video_id, len(regexp_extract_all(lower(text), '\[gelächter\]')) k, text from transcript_segments where text ilike '%gelächter%';
select sum(k) tags, count(distinct video_id) filter (where k>0) vids from l;
select text, count(*) from l group by 1 order by 2 desc limit 5;
select c.title, sum(k) tags, count(distinct l.video_id) filter (where k>0) vids from l join videos v on v.id=l.video_id join channels c on c.id=v.channel_id group by 1 order by 2 desc limit 5;
select count(*) n_tr, sum(v.duration_s)/3600.0 dur_h from videos v join transcripts t on t.video_id=v.id where v.channel_id='UCkiS_mf8Y6YkkVThPIn8uDQ' and not t.no_transcript;
select count(*) n_videos from videos where channel_id='UCkiS_mf8Y6YkkVThPIn8uDQ';
