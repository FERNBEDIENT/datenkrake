-- Brand pairs that are both nodes on many channel maps but never share an edge there
-- (an edge = at least 2 videos of that channel whose transcript names both brands).
with b as (select split_part(scope,':',2) cid, data from analysis_network where scope like 'brands:%'),
n as (select cid, x->>'$.id' brand from b, unnest(from_json(data->'$.nodes','["JSON"]')) t(x)),
e as (select cid, least(x->>'$.source', x->>'$.target') a, greatest(x->>'$.source', x->>'$.target') z
      from b, unnest(from_json(data->'$.edges','["JSON"]')) t(x)),
pairs as (select n1.cid, n1.brand a, n2.brand z from n n1 join n n2 on n1.cid=n2.cid and n1.brand < n2.brand)
select p.a, p.z, count(*) maps_with_both, count(e.cid) maps_with_edge
from pairs p left join e on e.cid=p.cid and e.a=p.a and e.z=p.z
group by all having count(e.cid)=0 order by maps_with_both desc limit 8;

-- Cross-check in the raw transcripts: videos naming Intel, Reolink, both (whole word, case-insensitive).
SET memory_limit='3GB';
with v as (
  select video_id,
         bool_or(regexp_matches(lower(text), '(^|[^a-zäöüß0-9])intel([^a-zäöüß0-9]|$)')) i,
         bool_or(regexp_matches(lower(text), '(^|[^a-zäöüß0-9])reolink([^a-zäöüß0-9]|$)')) r
  from transcript_segments group by 1)
select count(*) filter (where i) intel_videos, count(*) filter (where r) reolink_videos, count(*) filter (where i and r) both_videos
from v;
