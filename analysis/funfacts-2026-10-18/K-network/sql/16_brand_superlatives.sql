-- Brand graphs: channels with most / fewest brand nodes; strongest brand edge on any channel map.
with b as (select split_part(scope,':',2) cid, data from analysis_network where scope like 'brands:%')
select c.title, json_array_length(data->'$.nodes') brands, json_array_length(data->'$.edges') edges
from b join channels c on c.id=b.cid order by brands desc;

with b as (select split_part(scope,':',2) cid, data from analysis_network where scope like 'brands:%')
select c.title, x->>'$.source' s, x->>'$.target' t, (x->>'$.weight')::INT videos_with_both
from b join channels c on c.id=b.cid, unnest(from_json(data->'$.edges','["JSON"]')) u(x)
order by videos_with_both desc limit 3;
