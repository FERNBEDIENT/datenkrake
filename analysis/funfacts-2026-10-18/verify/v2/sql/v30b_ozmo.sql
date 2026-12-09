select c.title, count(*) from video_titles t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id where t.is_canonical and t.title ilike '%ozmo%' group by 1 order by 2 desc;
select count(*) from video_titles t where t.is_canonical and t.title ilike '%ozmo%' and t.title like '%950%';
