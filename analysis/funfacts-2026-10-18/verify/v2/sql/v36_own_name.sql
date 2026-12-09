create temp table tv as select v.id, v.channel_id from videos v where not v.is_short and v.channel_id in ('UCOyx07uWVpEgQClNRz2x-gA','UC0zj_ofOhrOkkXgLCRpOiBw','UCvU3GpIlqhoO64SKM53LEYw') and v.id in (select video_id from transcripts where not coalesce(no_transcript,false));
create temp table full_t as select s.video_id, lower(string_agg(s.text, ' ' order by s.idx)) t from transcript_segments s where s.video_id in (select id from tv) group by 1;
select c.title, count(*) n,
 sum(case when v.channel_id='UCOyx07uWVpEgQClNRz2x-gA' then regexp_matches(t,'alles\s+automatisch')::int
          when v.channel_id='UC0zj_ofOhrOkkXgLCRpOiBw' then regexp_matches(t,'stecker\s*-?\s*checker')::int
          else regexp_matches(t,'we\s*love\s*te(ch|c|k|x)|wie\s*love\s*tech')::int end) said
from full_t join videos v on v.id=full_t.video_id join channels c on c.id=v.channel_id group by 1;
-- loose ASR variants for WeLoveTech
select count(*) n, sum(regexp_matches(t,'\bw(e|ie|i)\s*-?love\b')::int) loose from full_t join videos v on v.id=full_t.video_id where v.channel_id='UCvU3GpIlqhoO64SKM53LEYw';
