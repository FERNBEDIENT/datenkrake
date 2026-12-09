-- Share of all 47*46/2 channel pairs with at least one shared commenter; same without the two channels with the fewest commenters.
with n as (select x->>'$.id' id, (x->>'$.commenters')::INT c
  from analysis_network, unnest(from_json(data->'$.nodes', '["JSON"]')) t(x) where scope='channels'),
e as (select e->>'$.source' a, e->>'$.target' b
  from analysis_network, unnest(from_json(data->'$.edges', '["JSON"]')) t(e) where scope='channels'),
small as (select id from n order by c limit 2)
select (select count(*) from n) nodes, count(*) edges, round(count(*) / (47*46/2.0), 4) share_all,
       count(*) filter (where a not in (select id from small) and b not in (select id from small)) edges_45,
       round(count(*) filter (where a not in (select id from small) and b not in (select id from small)) / (45*44/2.0), 4) share_45,
       (select string_agg(c.title, ', ') from small join channels c on c.id=small.id) excluded
from e;
