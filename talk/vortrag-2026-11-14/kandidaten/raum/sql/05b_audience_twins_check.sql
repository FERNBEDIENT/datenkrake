-- R05 check: does the pair survive a different overlap measure?
-- cosine = shared / sqrt(commenters_a * commenters_b); recomputed from weight and node sizes,
-- not from the stored jaccard.
WITH e AS (
  SELECT e->>'source' AS a, e->>'target' AS b, (e->>'weight')::int AS w
  FROM analysis_network n, unnest(from_json(n.data->'edges', '["json"]')) t(e) WHERE n.scope = 'channels'),
nd AS (
  SELECT x->>'id' AS id, (x->>'commenters')::int AS c
  FROM analysis_network n, unnest(from_json(n.data->'nodes', '["json"]')) t(x) WHERE n.scope = 'channels'),
u AS (
  SELECT x, y, w FROM (SELECT a x, b y, w FROM e UNION ALL SELECT b, a, w FROM e)
  WHERE x IN (SELECT channel_id FROM vis) AND y IN (SELECT channel_id FROM vis)),
cos AS (
  SELECT u.x, u.y, u.w / sqrt(na.c::double * nb.c) AS cosine
  FROM u JOIN nd na ON na.id = u.x JOIN nd nb ON nb.id = u.y),
best AS (SELECT x, arg_max(y, cosine) AS nearest, max(cosine) AS cosine FROM cos GROUP BY 1)
SELECT ra.name, vb.name AS nearest_by_cosine, round(b.cosine, 4) AS cosine,
       (SELECT b2.nearest FROM best b2 WHERE b2.x = b.nearest) = b.x AS mutual
FROM best b JOIN room ra ON ra.channel_id = b.x JOIN vis vb ON vb.channel_id = b.nearest
ORDER BY cosine DESC;

-- Richard Polzer and FERNBEDIENT: how many people is that?
SELECT (e->>'weight')::int AS shared_commenters, (e->>'jaccard')::double AS jaccard
FROM analysis_network n, unnest(from_json(n.data->'edges', '["json"]')) t(e)
WHERE n.scope = 'channels'
  AND ((e->>'source') = 'UCQFKC_zmRnhR3DcGL4JtWuQ' AND (e->>'target') = 'UCXHn09U_ix_Lk4URSoAiDig'
    OR (e->>'target') = 'UCQFKC_zmRnhR3DcGL4JtWuQ' AND (e->>'source') = 'UCXHn09U_ix_Lk4URSoAiDig');
