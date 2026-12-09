-- Keyword map: communities (cohorts) by size, with their labels and top keywords.
select (c->>'$.id')::INT AS id, (c->>'$.size')::INT AS size, c->>'$.label' AS cohort_label, c->'$.keywords' AS keywords
from analysis_network, unnest(from_json(data->'$.cohorts', '["JSON"]')) t(c)
where scope='keywords' order by size desc, id limit 5;

-- document frequency of the two biggest topic words, for comparison
select * from (with k as (select data from analysis_network where scope='keywords')
select unnest(from_json(data->'$.terms','["VARCHAR"]')) term, unnest(from_json(data->'$.n','["INTEGER"]')) documents,
       unnest(from_json(data->'$.cl','["INTEGER"]')) community
from k) where term in ('Home Assistant','PV','EcoFlow','Wechselrichter');
