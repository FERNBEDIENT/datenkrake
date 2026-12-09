create temp table o as select v.id, year(v.published_at) y, v.is_short, lower(a.data->>'$.opener') op from analysis_video a join videos v on v.id=a.video_id where v.channel_id='UCRDCsZvUg75Bibp9qYbHivw';
select y>=2025 recent, count(*) n, sum(regexp_matches(op, 'hallo und herzlich willkommen')::int) hello, sum(regexp_matches(op, 'herzlich willkommen|hallo')::int) anyhello from o where not is_short and y>=2017 group by 1;
select y, count(*), sum(regexp_matches(op, 'hallo und herzlich willkommen')::int) from o where not is_short group by 1 order by 1;
select left(op,160) from o where not is_short and y>=2025 limit 12;
-- does the greeting appear later in the transcript (first 120 s) for 2025+?
select count(distinct s.video_id) from transcript_segments s join o on o.id=s.video_id where o.y>=2025 and not o.is_short and s.start_s<180 and regexp_matches(lower(s.text),'herzlich willkommen|hallo');
select length(op) l from o limit 3;
select sum(starts_with(trim(op),'hallo und herzlich willkommen')::int) sw, sum(regexp_matches(left(op,60),'hallo und herzlich willkommen')::int) first60 from o where not is_short and y between 2017 and 2024;
