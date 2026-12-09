-- Per-channel brand graphs (scope brands:<channel>): in how many channel maps each brand is a node,
-- and which channel maps lack Home Assistant.
with b as (select split_part(scope,':',2) cid, data from analysis_network where scope like 'brands:%'),
nodes as (select cid, x->>'$.id' brand from b, unnest(from_json(data->'$.nodes','["JSON"]')) t(x))
select brand, count(*) channel_maps, (select count(*) from b) of_maps,
       (select string_agg(c.title, ', ') from b join channels c on c.id=b.cid
         where b.cid not in (select cid from nodes n2 where n2.brand='Home Assistant')) maps_without_home_assistant
from nodes group by brand order by channel_maps desc limit 10;
