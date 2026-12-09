-- Tipps, Tests & News: oldest video, years with uploads, Star Citizen era, first smart-home title, Shorts jump in June 2026.
select id, published_at, title from videos where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw' order by published_at limit 1;
select count(distinct year(published_at)) years_with_uploads, min(year(published_at)) y0, max(year(published_at)) y1, count(*) videos
from videos where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw';
select count(*) star_citizen, min(published_at) first_sc, max(published_at) last_sc from videos
where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw' and regexp_matches(title,'(?i)star citizen');
with o as (select *, row_number() over (order by published_at)-1 n_before from videos where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw')
select id, published_at, title, n_before from o
where regexp_matches(title,'(?i)smart ?home|smarthome|home ?assistant|alexa|homematic|\bhue\b|zigbee|homekit|iobroker|\bmatter\b|shelly')
order by published_at limit 1;
select date_trunc('month',published_at) m, count(*) uploads, sum(is_short::int) shorts from videos
where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw' and published_at >= '2026-04-01' group by 1 order by 1
