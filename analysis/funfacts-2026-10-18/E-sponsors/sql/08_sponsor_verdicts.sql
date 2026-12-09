-- LLM community verdict per sponsor brand, brands with >= 3 videos and >= 30 comments analysed
select brand, videos_analyzed, comments_analyzed, (data->>'$.overallScore')::int overall_score,
 (data->>'$.community.skepticismLevel')::int skepticism, (data->>'$.community.trustLevel')::int trust,
 data->>'$.community.priceSentiment' price_sentiment, data->>'$.verdict' verdict
from analysis_llm_sponsor where videos_analyzed>=3 and comments_analyzed>=30
qualify row_number() over (order by (data->>'$.overallScore')::int desc, videos_analyzed desc) <= 5
     or row_number() over (order by (data->>'$.overallScore')::int asc, videos_analyzed desc) <= 5
order by overall_score desc, videos_analyzed desc;
select count(*) brands_total, count(*) filter (where videos_analyzed>=3 and comments_analyzed>=30) brands_eligible,
 min((data->>'$.overallScore')::int) min_score, max((data->>'$.overallScore')::int) max_score,
 count(*) filter (where (data->>'$.community.skepticismLevel')::int = 5) skepticism_5
from analysis_llm_sponsor;
-- most sceptical audiences (skepticismLevel 5)
select brand, videos_analyzed, comments_analyzed, (data->>'$.community.skepticismLevel')::int skepticism, (data->>'$.overallScore')::int overall_score
from analysis_llm_sponsor where (data->>'$.community.skepticismLevel')::int = 5 order by comments_analyzed desc;
