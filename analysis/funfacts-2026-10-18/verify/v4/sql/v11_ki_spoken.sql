-- I044: spoken "KI" / "künstliche Intelligenz" per million words by year and channel
create temp table s as select v.channel_id, year(v.published_at) y, len(regexp_split_to_array(trim(lower(ts.text)), '\s+')) w,
  len(regexp_extract_all(lower(ts.text), '(^|[^a-zäöüß0-9])ki([^a-zäöüß0-9]|$)')) + len(regexp_extract_all(lower(ts.text), 'künstliche[rn]? intelligenz')) k
from transcript_segments ts join videos v on v.id=ts.video_id;
select y, sum(w) words, sum(k) hits, round(1e6*sum(k)/sum(w),1) per_m, round(sum(w)/nullif(sum(k),0)) every_n from s where y>=2018 group by 1 order by 1;
with p as (select channel_id, sum(w) filter (where y=2024) w24, sum(k) filter (where y=2024) k24, sum(w) filter (where y=2026) w26, sum(k) filter (where y=2026) k26 from s group by 1)
select count(*) n, sum((1.0*k26/w26 > 1.0*k24/w24)::INT) up, round(median(1e6*k24/w24)) med24, round(median(1e6*k26/w26)) med26 from p where w24>=20000 and w26>=20000;
-- per channel list, 2024 vs 2026
with p as (select channel_id, sum(w) filter (where y=2024) w24, sum(k) filter (where y=2024) k24, sum(w) filter (where y=2026) w26, sum(k) filter (where y=2026) k26 from s group by 1)
select c.title, w24, k24, w26, k26, round(1e6*k24/w24) r24, round(1e6*k26/w26) r26 from p join channels c on c.id=p.channel_id where w24>=20000 and w26>=20000 order by r26/nullif(r24,0) limit 8;
