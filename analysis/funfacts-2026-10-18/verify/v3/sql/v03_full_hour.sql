-- G015: share of long-form uploads at minute :00
create temp table t as select id, channel_id, year(published_at) y, minute(published_at)=0 m0, second(published_at) s, was_livestream from videos where not is_short;
select y, count(*) n, count(distinct channel_id) ch, round(100*avg(m0::int),1) pct from t where y in (2010,2011,2012,2015,2018,2020,2021,2022,2023,2024,2025,2026) group by 1 order by 1;
-- per channel mean, channels with >=20 long videos that year
select y, count(*) nch, round(100*avg(p),1) mean_pct from (select y, channel_id, avg(m0::int) p from t group by 1,2 having count(*)>=20) where y in (2011,2015,2020,2024,2025,2026) group by 1 order by 1;
-- excluding Streams-tab flagged
select y, round(100*avg(m0::int),1) pct_nonstream, count(*) from t where not was_livestream and y in (2011,2024,2025,2026) group by 1 order by 1;
-- seconds at :00 minute: scheduled publishes land at hh:00:00-ish?
select y, round(100*avg((m0 and s<5)::int),1) pct_00_00 from t where y in (2011,2024) group by 1;
-- 2011 who
select c.title, count(*) from t join channels c on c.id=t.channel_id where y=2011 group by 1 order by 2 desc;
