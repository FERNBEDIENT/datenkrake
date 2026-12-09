create temp table f as select v.id, v.channel_id, c.title ch, year(v.published_at) y, (t.data->>'$.textWords')::double tw, (t.data->>'$.width')::int w from thumbnail_features t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id where not v.is_short and v.published_at>='2016-01-01';
select y, count(*), round(avg(tw),2) mean, median(tw) med, count(distinct channel_id) ch from f group by 1 order by 1;
select y, count(*), round(avg(tw),1), median(tw), median(w), min(w), max(w) from f where ch='Smartzeug' group by 1 order by 1;
-- how much of 2018 mean is driven by which channel
select ch, count(*), round(avg(tw),1) from f where y=2018 group by 1 order by 2 desc;
select ch, count(*), round(avg(tw),1) from f where y=2026 group by 1 order by 2 desc limit 8;
-- width distribution per year
select y, median(w), avg((w>=1280)::int) hi from f group by 1 order by 1;
