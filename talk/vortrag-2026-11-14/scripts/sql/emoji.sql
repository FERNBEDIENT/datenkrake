-- method: Die häufigsten Emoji in allen gesammelten Kommentaren je Kanal (analysis_comments_channel.topEmojis, jedes Vorkommen gezählt, Antworten der Creator eingeschlossen, Hautton-Varianten getrennt); je Kanal die ersten fünf. rows_merged und values.merged fassen die Hauttöne zusammen (aus derselben Liste der 15 häufigsten je Kanal).
-- @rows
SELECT ch.key AS ch, u.e.emoji AS emoji, u.e.n AS count, u.rank
FROM analysis_comments_channel a JOIN ch USING (channel_id),
     (SELECT unnest(from_json(a.data->'topEmojis', '[{"emoji":"VARCHAR","n":"BIGINT"}]')) AS e,
             generate_subscripts(from_json(a.data->'topEmojis', '[{"emoji":"VARCHAR","n":"BIGINT"}]'), 1) AS rank) AS u
WHERE u.rank <= 5
ORDER BY ch.idx, u.rank;
-- @values
WITH t AS (
  SELECT ch.key, from_json(a.data->'topEmojis', '[{"emoji":"VARCHAR","n":"BIGINT"}]')[1] AS e
  FROM analysis_comments_channel a JOIN ch USING (channel_id)
  WHERE json_array_length(a.data->'topEmojis') > 0
),
-- tie: the same number of channels for two emoji -> the one that comes first in Unicode order
top AS (SELECT e.emoji AS emoji, count(*) AS channels FROM t GROUP BY 1 ORDER BY channels DESC, emoji LIMIT 1)
SELECT (SELECT count(*) FROM t) AS n, top.emoji AS most_common_top_emoji, top.channels AS channels_with_that_top
FROM top;
-- @rows rows_merged
-- skin tones merged (👍🏻 and 👍 count together), from the same top-15 list per channel
WITH e AS (
  SELECT ch.key, ch.idx, regexp_replace(u.e.emoji, '[\x{1F3FB}-\x{1F3FF}]', '', 'g') AS emoji, u.e.n AS n
  FROM analysis_comments_channel a JOIN ch USING (channel_id),
       unnest(from_json(a.data->'topEmojis', '[{"emoji":"VARCHAR","n":"BIGINT"}]')) AS u(e)
), m AS (SELECT key, idx, emoji, sum(n) AS count FROM e GROUP BY 1, 2, 3)
SELECT key AS ch, emoji, count, rank FROM (
  SELECT *, row_number() OVER (PARTITION BY key ORDER BY count DESC, emoji) AS rank FROM m)
WHERE rank <= 5 ORDER BY idx, rank;
-- @values merged
WITH e AS (
  SELECT ch.key, regexp_replace(u.e.emoji, '[\x{1F3FB}-\x{1F3FF}]', '', 'g') AS emoji, u.e.n AS n
  FROM analysis_comments_channel a JOIN ch USING (channel_id),
       unnest(from_json(a.data->'topEmojis', '[{"emoji":"VARCHAR","n":"BIGINT"}]')) AS u(e)
), top AS (SELECT key, first(emoji ORDER BY s DESC, emoji) AS emoji FROM (SELECT key, emoji, sum(n) AS s FROM e GROUP BY 1, 2) GROUP BY 1),
best AS (SELECT emoji, count(*) AS channels FROM top GROUP BY 1 ORDER BY channels DESC, emoji LIMIT 1)
SELECT best.emoji AS most_common_top_emoji, best.channels AS channels_with_that_top FROM best;
