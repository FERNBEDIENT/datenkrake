-- festland: connected channel pairs among the 39 and the closest audience pair in the room, from analysis_network (scope channels)
CREATE OR REPLACE TEMP VIEW room AS
SELECT unnest(['alex_kly','flotomation','haus_automation','jan_poertner','richard_polzer','simon42','smart_home_more',
               'smarterkram','smarthome_yourself','smartrev','smartzeug','spiel_und_zeug','t_flow','tristan','verdrahtet']) AS key;

CREATE OR REPLACE TEMP VIEW net_nodes AS
SELECT n->>'id' AS channel_id, (n->>'commenters')::bigint AS commenters, (n->>'x')::int AS x, (n->>'y')::int AS y
FROM (SELECT unnest(from_json(data->'nodes', '["json"]')) AS n FROM analysis_network WHERE scope = 'channels');

CREATE OR REPLACE TEMP VIEW net_edges AS
SELECT e->>'source' AS a, e->>'target' AS b, (e->>'weight')::bigint AS weight, (e->>'jaccard')::double AS jaccard
FROM (SELECT unnest(from_json(data->'edges', '["json"]')) AS e FROM analysis_network WHERE scope = 'channels');

SELECT (SELECT generated_at FROM analysis_network WHERE scope = 'channels') AS generated_at,
       (SELECT count(*) FROM net_nodes) AS nodes_all, (SELECT count(*) FROM net_nodes JOIN vch USING (channel_id)) AS nodes_39,
       (SELECT count(*) FROM net_edges) AS edges_all;

-- pairs among the 39: possible, connected (weight >= 1)
SELECT 39 * 38 / 2 AS pairs_total,
       count(*) FILTER (WHERE weight >= 1) AS pairs_connected,
       count(*) AS edges_between_39, min(weight) AS min_weight
FROM net_edges e JOIN vch ca ON ca.channel_id = e.a JOIN vch cb ON cb.channel_id = e.b;

-- closest pairs in the room and in the scene; jaccard recomputed from node commenter counts
SELECT ca.key AS a, cb.key AS b, e.weight, round(e.jaccard, 4) AS jaccard_stored,
       round(e.weight / (na.commenters + nb.commenters - e.weight)::double, 4) AS jaccard_recomputed,
       ca.key IN (SELECT key FROM room) AND cb.key IN (SELECT key FROM room) AS both_in_room
FROM net_edges e JOIN vch ca ON ca.channel_id = e.a JOIN vch cb ON cb.channel_id = e.b
JOIN net_nodes na ON na.channel_id = e.a JOIN net_nodes nb ON nb.channel_id = e.b
ORDER BY e.jaccard DESC LIMIT 8;

SELECT ca.key AS a, cb.key AS b, e.weight, round(e.jaccard, 4) AS jaccard
FROM net_edges e JOIN vch ca ON ca.channel_id = e.a JOIN vch cb ON cb.channel_id = e.b
WHERE ca.key IN (SELECT key FROM room) AND cb.key IN (SELECT key FROM room)
ORDER BY e.jaccard DESC LIMIT 5;

-- unconnected channels: which channels have the fewest partners (an "archipelago" check)
SELECT c.key, count(e.a) AS partners
FROM vch c LEFT JOIN (SELECT e.a, e.b FROM net_edges e JOIN vch x ON x.channel_id = e.a JOIN vch y ON y.channel_id = e.b) e
  ON c.channel_id IN (e.a, e.b)
GROUP BY c.key ORDER BY partners LIMIT 8;
