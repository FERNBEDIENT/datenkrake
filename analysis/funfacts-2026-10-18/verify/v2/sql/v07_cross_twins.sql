create temp table lf as select v.id, v.channel_id, c.title ch, v.title, v.published_at, ('0x'||t.source_phash)::UBIGINT h, t.source_phash ph
 from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id where not v.is_short and t.source_phash is not null;
select count(*) from lf;
create temp table pr as select a.id ia, b.id ib, a.ch ca, b.ch cb, a.title ta, b.title tb, a.ph pa, b.ph pb, abs(date_diff('day', a.published_at, b.published_at)) dd, bit_count(xor(a.h,b.h)) hd
 from lf a join lf b on a.id<b.id and a.channel_id<>b.channel_id where bit_count(xor(a.h,b.h))<=2;
select count(*) all_pairs, sum((dd<=7)::int) within_7d from pr;
-- hash structure: distinct bytes
create temp table pr2 as select *, (select count(distinct substr(pa, 2*i+1, 2)) from range(8) r(i)) nb from pr;
select nb>=4 structured, count(*), sum((dd<=7)::int) within7 from pr2 group by 1;
select hd, dd, ca, ta, cb, tb from pr2 where nb>=4 and dd>7 order by dd;
select nb, pa, ca, ta, cb, tb from pr2 where nb<4 limit 8;
select count(*) from pr2 where nb>=4 and pa=pb;
