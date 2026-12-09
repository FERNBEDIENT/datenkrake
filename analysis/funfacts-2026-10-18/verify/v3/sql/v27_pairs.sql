-- K115: channel pairs that share at least one commenter
create temp table e as select * from (select unnest(from_json(data->'$.edges','[{"source":"VARCHAR","target":"VARCHAR","weight":"DOUBLE","jaccard":"DOUBLE"}]'), recursive:=true) from analysis_network where scope='channels');
create temp table n as select * from (select unnest(from_json(data->'$.nodes','[{"id":"VARCHAR","title":"VARCHAR","commenters":"INTEGER","comments":"INTEGER"}]'), recursive:=true) from analysis_network where scope='channels');
select count(*) nodes from n;
select count(*) edges, count(*) filter (where weight>=1) w1, min(weight) minw, count(distinct least(source,target)||greatest(source,target)) uniq from e;
select title, commenters from n order by commenters limit 4;
select count(*) edges_ex2 from e where source not in (select id from n order by commenters limit 2) and target not in (select id from n order by commenters limit 2);
select generated_at from analysis_network where scope='channels';
select count(*) filter (where weight>=10) w10, count(*) filter (where weight>=100) w100 from e;
