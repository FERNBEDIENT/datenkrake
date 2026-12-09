-- Keyword map: words with the most neighbours (unweighted degree on the stored edge list) and their document frequency.
with k as (select data from analysis_network where scope='keywords'),
terms as (select unnest(from_json(data->'$.terms','["VARCHAR"]')) term, unnest(from_json(data->'$.n','["INTEGER"]')) df,
                 unnest(from_json(data->'$.cl','["INTEGER"]')) cl,
                 generate_subscripts(from_json(data->'$.terms','["VARCHAR"]'),1)-1 idx from k),
ed as (select unnest(from_json(data->'$.es','["INTEGER"]')) s, unnest(from_json(data->'$.et','["INTEGER"]')) t from k),
deg as (select v, count(*) d from (select s v from ed union all select t from ed) group by v)
select terms.term, deg.d neighbours, terms.df documents, terms.cl community,
       (select count(*) from terms) n_words, (select count(*) from ed) n_edges
from deg join terms on terms.idx=deg.v order by neighbours desc limit 10;
