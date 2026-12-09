create temp table lf as select v.id, v.channel_id, c.title ch, v.title, v.published_at, ('0x'||t.source_phash)::UBIGINT h, t.source_phash ph
 from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id where not v.is_short and t.source_phash is not null;
create temp table pr as select a.id ia, b.id ib, a.ch ca, b.ch cb, a.title ta, b.title tb, a.ph pa, b.ph pb, abs(date_diff('day', a.published_at, b.published_at)) dd, bit_count(xor(a.h,b.h)) hd
 from lf a join lf b on a.id<b.id and a.channel_id<>b.channel_id where bit_count(xor(a.h,b.h))<=2 and (select count(distinct substr(a.ph, 2*i+1, 2)) from range(8) r(i))>=4;
select count(*) n, sum((pa=pb)::int) exact, sum(regexp_matches(ta||' '||tb, '(?i)podcast|techtumult|squad|episode|showcase|community vorstellung|youtuber aus der|^#\d+|#\d+ -')::int) joint from pr;
select hd, dd, ca, left(ta,60) ta, cb, left(tb,60) tb from pr where not regexp_matches(ta||' '||tb, '(?i)podcast|techtumult|squad|episode|showcase|community vorstellung|youtuber aus der|^#\d+|#\d+ -');
select ca, cb, count(*) from pr group by 1,2 order by 3 desc limit 12;
