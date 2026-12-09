-- Keyword map: strongest edges. ew = round(jaccard of the two words' document sets * 100);
-- documents = canonical titles, transcripts and comments (see apps/worker/src/jobs/analyze-keyword-network.ts).
with k as (select data from analysis_network where scope='keywords'),
terms as (select unnest(from_json(data->'$.terms','["VARCHAR"]')) term, unnest(from_json(data->'$.n','["INTEGER"]')) df,
                 generate_subscripts(from_json(data->'$.terms','["VARCHAR"]'),1)-1 idx from k),
ed as (select unnest(from_json(data->'$.es','["INTEGER"]')) s, unnest(from_json(data->'$.et','["INTEGER"]')) t,
              unnest(from_json(data->'$.ew','["INTEGER"]')) w from k)
select a.term, b.term, ed.w jaccard_x100, a.df, b.df
from ed join terms a on a.idx=ed.s join terms b on b.idx=ed.t order by w desc limit 10;

-- where "OZMO" sits in canonical titles, per channel
select c.title, count(*) titles from video_titles t join videos v on v.id=t.video_id join channels c on c.id=v.channel_id
where t.is_canonical and t.title ilike '%ozmo%' group by 1 order by 2 desc;
