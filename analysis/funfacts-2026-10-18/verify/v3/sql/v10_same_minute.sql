-- G039: most channels publishing in the same minute
select date_trunc('minute', published_at) m, count(distinct channel_id) ch, count(*) n from videos group by 1 order by 2 desc limit 5;
select v.id, c.title ch, v.published_at, v.is_short, v.title from videos v join channels c on c.id=v.channel_id where v.published_at between '2024-09-09 16:00' and '2024-09-09 23:59' order by published_at;
select v.id, c.title ch, v.published_at, v.title from videos v join channels c on c.id=v.channel_id where v.published_at between '2023-07-30 19:55' and '2023-07-30 20:05' order by published_at;
;
select v.id, c.title ch, v.published_at utc, v.is_short, v.title from videos v join channels c on c.id=v.channel_id where v.published_at between '2024-09-09 14:00' and '2024-09-09 21:59' order by published_at;
select v.id, c.title ch, v.published_at utc, v.title from videos v join channels c on c.id=v.channel_id where v.published_at between '2023-07-30 17:55' and '2023-07-30 18:05' order by published_at;
