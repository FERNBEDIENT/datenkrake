-- F085 WeLoveTech: what is said in the first 20 s
with t as (select s.video_id, string_agg(s.text, ' ' order by s.idx) txt from transcript_segments s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id where c.title='WeLoveTech' and not v.is_short and s.start_s<4 group by 1)
select count(*) n, round(avg((txt ilike '%herzlich willkommen%')::int),3) hhw from t;
select s.video_id, v.title, string_agg(round(s.start_s,1)||': '||s.text, ' | ' order by s.idx) from transcript_segments s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id join (select distinct video_id from heatmap_markers) h on h.video_id=v.id where c.title='WeLoveTech' and not v.is_short and s.start_s<16 group by 1,2 limit 4
