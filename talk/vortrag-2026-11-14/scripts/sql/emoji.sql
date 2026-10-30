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
)
SELECT count(*) AS n,
       mode(e.emoji) AS most_common_top_emoji,
       count(*) FILTER (WHERE e.emoji = (SELECT mode(e.emoji) FROM t)) AS channels_with_that_top
FROM t;
