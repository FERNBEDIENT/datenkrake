-- I107: Tipps, Tests & News uploads per month 2026; years with uploads per channel
select strftime(published_at,'%Y-%m') m, count(*) n, count(*) filter (where is_short) shorts, min(first_seen_at) fs_min from videos where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw' and published_at>='2026-01-01' group by 1 order by 1;
select strftime(published_at,'%Y-%m') m, count(*) filter (where is_short) shorts from videos where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw' and published_at>='2025-06-01' and published_at<'2026-01-01' group by 1 order by 1;
select c.title, count(distinct year(published_at)) yrs, min(year(published_at)) y0 from videos v join channels c on c.id=v.channel_id group by 1 order by 2 desc limit 4;
-- shorts first_seen vs published for June 2026
select count(*) filter (where first_seen_at - published_at < interval 1 day) seen_within_day, count(*) from videos where channel_id='UC-5KmnMSdcO0w1ignxi4Ofw' and is_short and published_at between '2026-06-01' and '2026-07-01';
