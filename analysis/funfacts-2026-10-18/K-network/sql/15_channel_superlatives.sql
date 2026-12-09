-- Channel graph superlatives: top pairs by weight and by jaccard.
with e as (select e->>'$.source' a, e->>'$.target' b, (e->>'$.weight')::INT w, (e->>'$.jaccard')::DOUBLE j
  from analysis_network, unnest(from_json(data->'$.edges','["JSON"]')) t(e) where scope='channels'),
n as (select x->>'$.id' id, x->>'$.title' title
  from analysis_network, unnest(from_json(data->'$.nodes','["JSON"]')) t(x) where scope='channels')
select * from (
  (select 'by weight' what, na.title ta, nb.title tb, w, j from e join n na on na.id=a join n nb on nb.id=b order by w desc limit 2)
  union all
  (select 'by jaccard', na.title, nb.title, w, j from e join n na on na.id=a join n nb on nb.id=b order by j desc limit 2)
  union all
  (select 'by weight, lowest', na.title, nb.title, w, j from e join n na on na.id=a join n nb on nb.id=b order by w, j limit 1)
) order by what;

-- degree extremes
with e as (select e->>'$.source' a, e->>'$.target' b
  from analysis_network, unnest(from_json(data->'$.edges','["JSON"]')) t(e) where scope='channels'),
n as (select x->>'$.id' id, x->>'$.title' title, (x->>'$.commenters')::INT c
  from analysis_network, unnest(from_json(data->'$.nodes','["JSON"]')) t(x) where scope='channels'),
deg as (select n.id, n.title, n.c, count(e.a) d from n left join e on n.id = e.a or n.id = e.b group by all)
select title, c commenters, d degree, count(*) over (partition by d) channels_with_this_degree from deg order by d, c;

-- the pair without any shared commenter whose smaller channel has the most commenters
with e as (select e->>'$.source' a, e->>'$.target' b
  from analysis_network, unnest(from_json(data->'$.edges','["JSON"]')) t(e) where scope='channels'),
n as (select x->>'$.id' id, x->>'$.title' title, (x->>'$.commenters')::INT c
  from analysis_network, unnest(from_json(data->'$.nodes','["JSON"]')) t(x) where scope='channels')
select x.title, x.c, y.title, y.c, least(x.c,y.c) smaller from n x join n y on x.id<y.id
where not exists (select 1 from e where (e.a=x.id and e.b=y.id) or (e.a=y.id and e.b=x.id))
order by smaller desc limit 3;
