-- method: Kanalnetz aus analysis_network (scope channels): Kante = Zahl der Menschen, die bei beiden Kanälen kommentiert haben (alle gesammelten Kommentare samt Antworten, ohne Mindestzahl), Jaccard = gemeinsame geteilt durch alle Kommentierenden der beiden; auf der Folie als Ring in der Reihenfolge des Winkels im gespeicherten Layout (1000 × 1000), die Anwesenden gleichmäßig über den Ring verteilt; nur die 39 Kiosk-Kanäle und ihre Kanten untereinander. Der Browser wählt das engste Paar unter den Anwesenden (höchster Jaccard). Podcast: Uploads von haus:automation und verdrahtet, die höchstens 60 Sekunden auseinanderliegen.
CREATE TEMP TABLE _net AS SELECT data FROM analysis_network WHERE scope = 'channels';
CREATE TEMP TABLE _nodes AS
SELECT n.id, n.x, n.y, n.commenters, n.comments, n.community
FROM (SELECT unnest(from_json(data->'nodes', '[{"id":"VARCHAR","x":"DOUBLE","y":"DOUBLE","commenters":"BIGINT","comments":"BIGINT","community":"INTEGER"}]')) AS n FROM _net);
CREATE TEMP TABLE _edges AS
SELECT e.source, e.target, e.weight, e.jaccard
FROM (SELECT unnest(from_json(data->'edges', '[{"source":"VARCHAR","target":"VARCHAR","weight":"BIGINT","jaccard":"DOUBLE"}]')) AS e FROM _net);
-- @rows nodes
SELECT ch.key AS ch, round(n.x)::INTEGER AS x, round(n.y)::INTEGER AS y, n.commenters, n.community
FROM _nodes n JOIN ch ON ch.channel_id = n.id ORDER BY ch.idx;
-- @rows edges
SELECT a.key AS a, b.key AS b, e.weight, e.jaccard
FROM _edges e JOIN ch a ON a.channel_id = e.source JOIN ch b ON b.channel_id = e.target
WHERE e.weight > 0 ORDER BY e.weight DESC, a.key, b.key;
-- @values
SELECT count(*) AS pairs_connected,
       (SELECT count(*) * (count(*) - 1) / 2 FROM ch) AS pairs_total,
       (SELECT count(*) FROM ch) AS n,
       (SELECT berlin(max(generated_at))::DATE FROM analysis_network WHERE scope = 'channels') AS generated
FROM _edges e JOIN ch a ON a.channel_id = e.source JOIN ch b ON b.channel_id = e.target
WHERE e.weight > 0;
-- @rows podcast
SELECT a.pub_local AS haus_automation_local, epoch(b.published_at - a.published_at) AS seconds_apart,
       a.title AS haus_automation_title, b.title AS verdrahtet_title
FROM v a JOIN v b ON abs(epoch(b.published_at - a.published_at)) <= 60
WHERE a.key = 'haus_automation' AND b.key = 'verdrahtet'
ORDER BY a.published_at, b.published_at, a.id, b.id;
