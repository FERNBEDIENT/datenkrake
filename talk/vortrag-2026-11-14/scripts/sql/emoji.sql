-- method: Die häufigsten Emoji in allen gesammelten Kommentaren je Kanal (analysis_comments_channel.topEmojis, jedes Vorkommen gezählt, Antworten der Creator eingeschlossen, Hautton-Varianten getrennt); je Kanal die ersten fünf.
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
