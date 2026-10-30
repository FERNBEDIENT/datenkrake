-- R05 Audience twins: haus:automation and verdrahtet are each other's closest audience,
-- and in January 2018 they went online with a joint podcast in the same second.
-- analysis_network scope 'channels' (generated 2026-10-30 03:09 UTC): an edge per channel
-- pair, weight = people who commented on both, jaccard = weight / people on either.

CREATE OR REPLACE TEMP TABLE edges AS
SELECT e->>'source' AS a, e->>'target' AS b, (e->>'weight')::int AS w, (e->>'jaccard')::double AS j
FROM analysis_network n, unnest(from_json(n.data->'edges', '["json"]')) t(e)
WHERE n.scope = 'channels';
CREATE OR REPLACE TEMP TABLE nodes AS
SELECT x->>'id' AS id, (x->>'commenters')::int AS commenters
FROM analysis_network n, unnest(from_json(n.data->'nodes', '["json"]')) t(x)
WHERE n.scope = 'channels';
-- both directions, visible channels only
CREATE OR REPLACE TEMP TABLE und AS
SELECT x, y, w, j FROM (SELECT a x, b y, w, j FROM edges UNION ALL SELECT b, a, w, j FROM edges)
WHERE x IN (SELECT channel_id FROM vis) AND y IN (SELECT channel_id FROM vis);

-- 1) each room channel's nearest neighbour among all 38 other visible channels
CREATE OR REPLACE TEMP TABLE nn AS
SELECT x, arg_max(y, j) AS nearest, max(j) AS j FROM und GROUP BY 1;
SELECT r.name, v.name AS nearest_of_38, round(nn.j, 4) AS jaccard,
       (SELECT n2.nearest FROM nn n2 WHERE n2.x = nn.nearest) = nn.x AS mutual
FROM nn JOIN room r ON r.channel_id = nn.x JOIN vis v ON v.channel_id = nn.nearest
ORDER BY jaccard DESC;

-- 2) the twins in numbers
SELECT ra.name AS a, rb.name AS b, u.w AS shared_commenters, round(u.j, 4) AS jaccard,
       na.commenters AS commenters_a, nb.commenters AS commenters_b,
       round(100.0 * u.w / nb.commenters, 1) AS pct_of_b_commenters_also_at_a
FROM und u JOIN room ra ON ra.channel_id = u.x JOIN room rb ON rb.channel_id = u.y
JOIN nodes na ON na.id = u.x JOIN nodes nb ON nb.id = u.y
WHERE ra.name = 'haus:automation' AND rb.name = 'verdrahtet';

-- 3) haus:automation's top five audience neighbours (quiz distractors)
SELECT v.name, round(u.j, 4) AS jaccard, u.w AS shared_commenters
FROM und u JOIN vis v ON v.channel_id = u.y
WHERE u.x = 'UCRDCsZvUg75Bibp9qYbHivw' ORDER BY u.j DESC LIMIT 5;

-- 4) the joint 2018 podcast: uploads of the two channels within 60 seconds of each other
SELECT timezone('Europe/Berlin', a.published_at::timestamptz) AS haus_automation_berlin,
       epoch(b.published_at - a.published_at) AS seconds_apart, a.title AS haus_automation_title, b.title AS verdrahtet_title
FROM videos a JOIN videos b ON abs(epoch(b.published_at - a.published_at)) <= 60
WHERE a.channel_id = 'UCRDCsZvUg75Bibp9qYbHivw' AND b.channel_id = 'UCYh0OOdITnYFgkO_vjuvupA'
ORDER BY a.published_at;

-- 5) all "Smart Home Podcast" episodes of the two channels in 2018
SELECT CASE v.channel_id WHEN 'UCRDCsZvUg75Bibp9qYbHivw' THEN 'haus:automation' ELSE 'verdrahtet' END AS ch,
       v.published_at::date AS d, v.title
FROM videos v
WHERE v.channel_id IN ('UCRDCsZvUg75Bibp9qYbHivw', 'UCYh0OOdITnYFgkO_vjuvupA')
  AND v.title ILIKE 'Smart Home Podcast%' ORDER BY v.published_at;
