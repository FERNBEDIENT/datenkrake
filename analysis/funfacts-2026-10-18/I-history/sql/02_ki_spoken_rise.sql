-- "KI" / "künstliche Intelligenz" per million spoken words: by year (pooled), then per channel 2024 vs 2026.
create temp table s as
  select year(v.published_at) y, v.channel_id, sum(len(string_split(trim(t.text),' '))) w,
         sum(len(regexp_extract_all(t.text,'(?i)\bki\b|künstliche intelligenz'))) ki
  from transcript_segments t join videos v on v.id=t.video_id where trim(t.text)<>'' group by all;
select y, sum(w) words, sum(ki) ki, round(sum(ki)*1e6/sum(w),0) ki_per_mio, round(sum(w)/nullif(sum(ki),0)) words_per_ki from s where y>=2018 group by y order by y;
with p as (select channel_id, sum(case when y=2024 then w end) w24, sum(case when y=2024 then ki end) k24,
                  sum(case when y=2026 then w end) w26, sum(case when y=2026 then ki end) k26 from s group by 1)
select count(*) channels, sum((k26*1e6/w26 > k24*1e6/w24)::int) up, sum((k26*1e6/w26 < k24*1e6/w24)::int) down,
       median(k24*1e6/w24) med24, median(k26*1e6/w26) med26 from p where w24>=20000 and w26>=20000;
with p as (select channel_id, sum(case when y=2026 then w end) w26, sum(case when y=2026 then ki end) k26 from s group by 1)
select c.title, w26, k26, round(k26*1e6/w26) per_mio from p join channels c on c.id=p.channel_id where w26>=20000 order by per_mio desc limit 5
