-- Keyword map: the smallest communities and all their words (ordered by document frequency).
with k as (select data from analysis_network where scope='keywords'),
terms as (select unnest(from_json(data->'$.terms','["VARCHAR"]')) term, unnest(from_json(data->'$.cl','["INTEGER"]')) cl,
                 unnest(from_json(data->'$.n','["INTEGER"]')) df from k)
select cl, count(*) words, string_agg(term, ' / ' order by df desc) members
from terms group by cl order by words, cl limit 6;
