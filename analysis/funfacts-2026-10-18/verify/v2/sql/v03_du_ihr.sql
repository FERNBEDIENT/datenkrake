create temp table p as select v.channel_id,
 sum(len(regexp_extract_all(lower(text), '\b(du|dich|dir|kannst|hast|siehst)\b'))) du,
 sum(len(regexp_extract_all(lower(text), '\b(euch|könnt|habt|seht|euer|eure)\b'))) ihr,
 sum(len(regexp_extract_all(lower(text), '\beuch\b'))) euch,
 sum(len(regexp_extract_all(lower(text), '\bihnen\b'))) ihnen,
 sum(len(regexp_extract_all(lower(text), '\bdu\b'))) du_only,
 sum(len(string_split(trim(text), ' '))) words
from transcript_segments s join videos v on v.id=s.video_id group by 1;
select c.title, du, ihr, du_only, round(100.0*du/(du+ihr),1) du_pct, euch, ihnen, words from p join channels c on c.id=p.channel_id order by du_pct;
select sum(euch), sum(ihnen), sum(words) from p;
