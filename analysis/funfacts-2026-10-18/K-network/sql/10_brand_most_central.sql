-- Per channel brand graph: the brand with the largest weighted degree (sum of co-mention video counts); how often each brand wins.
with b as (select split_part(scope,':',2) cid, data from analysis_network where scope like 'brands:%'),
e as (select cid, x->>'$.source' s, x->>'$.target' t, (x->>'$.weight')::INT w
      from b, unnest(from_json(data->'$.edges','["JSON"]')) u(x)),
wd as (select cid, brand, sum(w) w from (select cid, s brand, w from e union all select cid, t, w from e) group by all),
top as (select cid, arg_max(brand, w) brand from wd group by cid)
select brand, count(*) channels_where_most_central, (select count(distinct cid) from e) channels_with_edges
from top group by brand order by 2 desc;
