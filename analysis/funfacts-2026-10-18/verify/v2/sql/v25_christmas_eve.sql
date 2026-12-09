SET TimeZone='UTC';
create temp table x as select v.*, timezone('Europe/Berlin', published_at::timestamptz)::timestamp lt from videos v;
select count(*) n, count(distinct year(lt)) n_years from x where month(lt)=12 and day(lt)=24;
select c.title, count(distinct year(lt)) yrs, count(*) n, string_agg(distinct year(lt)::varchar, ',') from x join channels c on c.id=x.channel_id where month(lt)=12 and day(lt)=24 group by 1 order by 2 desc limit 5;
select lt, title, is_short from x where channel_id='UCd-TcFifNC20TrnEiESNumw' and month(lt)=12 and day(lt)=24 order by 1;
-- UTC version
select c.title, count(distinct year(published_at)) yrs from videos x join channels c on c.id=x.channel_id where month(published_at)=12 and day(published_at)=24 group by 1 order by 2 desc limit 3;
