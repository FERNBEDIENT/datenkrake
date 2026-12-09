-- Closest audience neighbour (max jaccard) of every channel; who is chosen most; how many pairs are mutual.
with e as (
  select e->>'$.source' a, e->>'$.target' b, (e->>'$.jaccard')::DOUBLE j
  from analysis_network, unnest(from_json(data->'$.edges', '["JSON"]')) t(e) where scope='channels'),
both_ as (select a src, b dst, j from e union all select b, a, j from e),
nn as (select src, arg_max(dst, j) dst, max(j) j from both_ group by src)
select c.title as chosen_as_nearest, count(*) n_channels,
       (select count(*) from nn x join nn y on x.dst=y.src and y.dst=x.src) // 2 as mutual_pairs,
       (select count(*) from nn) as channels
from nn join channels c on c.id=nn.dst
group by c.title order by n_channels desc limit 5;

-- the nine channels whose nearest neighbour is Steuer dein Leben
with e as (
  select e->>'$.source' a, e->>'$.target' b, (e->>'$.jaccard')::DOUBLE j
  from analysis_network, unnest(from_json(data->'$.edges', '["JSON"]')) t(e) where scope='channels'),
both_ as (select a src, b dst, j from e union all select b, a, j from e),
nn as (select src, arg_max(dst, j) dst, max(j) j from both_ group by src)
select s.title, round(nn.j, 4) jaccard from nn join channels s on s.id=nn.src join channels d on d.id=nn.dst
where d.title='Steuer dein Leben' order by nn.j desc;
