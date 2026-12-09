create temp table t as select year(published_at) y, channel_id, regexp_matches(title, '(?i)home[\s-]?assistant') ha from videos where not is_short and published_at>='2015-01-01';
select y, count(*), round(100*avg(ha::int),1) pct, sum(ha::int) from t group by 1 order by 1;
-- channels present in both 2024 and 2026 with >=10 videos each: within-channel change
create temp table pc as select channel_id, avg(case when y=2024 then ha::int end) p24, avg(case when y=2026 then ha::int end) p26, count(*) filter (where y=2024) n24, count(*) filter (where y=2026) n26 from t group by 1;
select count(*) n_ch, sum((p26<p24)::int) down, sum((p26>p24)::int) up, round(100*avg(p24),1) mean24, round(100*avg(p26),1) mean26, round(100*sum(p24*n24)/sum(n24),1) w24, round(100*sum(p26*n24)/sum(n24),1) w26_fixed_mix from pc where n24>=10 and n26>=10;
select c.title, n24, round(100*p24) p24, n26, round(100*p26) p26 from pc join channels c on c.id=pc.channel_id where n24>=10 and n26>=10 order by n24 desc;
