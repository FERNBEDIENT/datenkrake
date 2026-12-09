-- I100: share of long-form titles naming Home Assistant, by year; channels heavy on it in 2024
create temp table t as select c.title ch, v.channel_id, year(v.published_at) y, v.is_short, regexp_matches(lower(v.title), 'home[ -]?assistant') ha from videos v join channels c on c.id=v.channel_id;
select y, count(*) filter (where not is_short) n_long, round(100*avg(ha::INT) filter (where not is_short),1) pct_long, round(100*avg(ha::INT),1) pct_all from t where y>=2019 group by 1 order by 1;
create temp table p as select ch, count(*) filter (where y=2024) n24, avg(ha::INT) filter (where y=2024) s24, count(*) filter (where y=2026) n26, avg(ha::INT) filter (where y=2026) s26 from t where not is_short group by 1;
select ch, n24, round(100*s24,1) p24, n26, round(100*s26,1) p26 from p where s24>=0.25 order by s26-s24;
select count(*) n, sum((s26<s24)::INT) lower26, sum((s26 is null)::INT) none26 from p where s24>=0.25;
-- pooled change weighted equally per channel (channels with >=10 long titles in both years)
select round(100*avg(s24),1), round(100*avg(s26),1), count(*) from p where n24>=10 and n26>=10;
-- channel mix: share of 2024 vs 2026 long-form titles by heavy-HA channels
select y, count(*) from t where not is_short and y in (2024,2026) and ch in (select ch from p where s24>=0.25) group by 1;
;
-- spoken: "home assistant" per million words, by year (all transcripts)
with s as (select year(v.published_at) y, len(regexp_split_to_array(trim(ts.text), '\s+')) w, len(regexp_extract_all(lower(ts.text), 'home ?assistant')) k from transcript_segments ts join videos v on v.id=ts.video_id where year(v.published_at) between 2022 and 2026)
select y, sum(w) words, sum(k) hits, round(1e6*sum(k)/sum(w)) per_m from s group by 1 order by 1;
