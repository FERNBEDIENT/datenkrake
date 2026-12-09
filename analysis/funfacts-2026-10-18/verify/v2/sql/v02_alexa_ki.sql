create temp table t as select year(published_at) y, channel_id, title, regexp_matches(title, '(?i)alexa') alexa, regexp_matches(title, '\b(KI|AI)\b') ki_strict, regexp_matches(title, '(?i)\b(KI|AI)\b|ChatGPT|Claude|Gemini|OpenAI|\bLLM') ki_broad from videos where not is_short;
select y, count(*) n, sum(alexa::int) alexa, round(100*avg(alexa::int),1) alexa_pct, sum(ki_strict::int) ki_s, sum(ki_broad::int) ki_b, round(100*avg(ki_broad::int),1) ki_pct, count(distinct case when ki_broad then channel_id end) ki_ch, count(distinct case when alexa then channel_id end) al_ch from t where y>=2015 group by 1 order by 1;
-- KI-AI with case-insensitive 'ai' check: false hits?
select title from t where y=2026 and ki_broad and not regexp_matches(title,'\bKI\b') limit 30;
-- concentration of 2017 Alexa titles and 2026 KI titles
select c.title, count(*) from t join channels c on c.id=t.channel_id where y=2017 and alexa group by 1 order by 2 desc;
select c.title, count(*) from t join channels c on c.id=t.channel_id where y=2026 and ki_broad group by 1 order by 2 desc limit 6;
-- 2017 channels present
select count(distinct channel_id) from t where y=2017;
