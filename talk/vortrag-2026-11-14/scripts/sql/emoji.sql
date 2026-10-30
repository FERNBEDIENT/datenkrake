-- method: Die häufigsten Emoji in allen gesammelten Kommentaren je Kanal (analysis_comments_channel.topEmojis, die 15 häufigsten je Kanal, jedes Vorkommen gezählt, Antworten der Creator eingeschlossen). Auf der Folie steht je Kanal sein eigenes Emoji: das mit dem größten Faktor zwischen seinem Anteil in dieser Kommentarspalte und seinem Anteil in allen 39 (mindestens 10-mal; Hauttöne und Varianten zusammengefasst); zwei Kanäle zeigen nie dasselbe. „Öfter als bei allen anderen zusammen“ gilt nur, wenn es auch die obere Grenze schlägt: bei Kanälen ohne das Emoji unter ihren 15 zählt die kleinste Zahl ihrer Liste. rows und rows_merged sind die ersten fünf je Kanal (rows_merged mit zusammengefassten Hauttönen), values die Zahl der Kanäle mit demselben ersten Emoji.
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
-- @rows signature
-- each channel's own emoji: its share in the channel's list against its share in all lists
-- (lift), skin tones and U+FE0F merged, at least 10 times; the five strongest per channel.
-- others_upper: the most all other channels together can have of it (their count where it is
-- in their top 15, else their smallest listed count).
WITH raw AS (
  SELECT ch.key, ch.idx, u.e.emoji AS raw, u.e.n AS n
  FROM analysis_comments_channel a JOIN ch USING (channel_id),
       unnest(from_json(a.data->'topEmojis', '[{"emoji":"VARCHAR","n":"BIGINT"}]')) AS u(e)
), lim AS (SELECT key, min(n) AS floor_n FROM raw GROUP BY 1),
m AS (
  SELECT key, idx, regexp_replace(raw, '[\x{1F3FB}-\x{1F3FF}\x{FE0F}]', '', 'g') AS emoji, sum(n) AS n
  FROM raw GROUP BY 1, 2, 3
), tot AS (SELECT key, sum(n) AS tn FROM m GROUP BY 1),
sc AS (SELECT emoji, sum(n) AS sn FROM m GROUP BY 1),
allm AS (SELECT sum(n) AS an FROM m),
cand AS (
  SELECT m.key, m.idx, m.emoji, m.n, (m.n::DOUBLE / tot.tn) / (sc.sn::DOUBLE / allm.an) AS lift
  FROM m JOIN tot USING (key) JOIN sc USING (emoji), allm
  WHERE m.n >= 10
  QUALIFY row_number() OVER (PARTITION BY m.key ORDER BY lift DESC, m.n DESC, m.emoji) <= 5
), up AS (
  SELECT c.key, c.emoji, sum(coalesce(o.n, l.floor_n)) AS others_upper
  FROM cand c JOIN lim l ON l.key <> c.key LEFT JOIN m o ON o.key = l.key AND o.emoji = c.emoji
  GROUP BY 1, 2
)
SELECT c.key AS ch,
       -- a lone basic-plane symbol (➡, ✌) needs U+FE0F to show as emoji
       CASE WHEN length(c.emoji) = 1 AND unicode(c.emoji) < 11264 THEN c.emoji || chr(65039) ELSE c.emoji END AS emoji,
       c.n AS count, round(c.lift, 1) AS lift, up.others_upper,
       row_number() OVER (PARTITION BY c.key ORDER BY c.lift DESC, c.n DESC, c.emoji) AS rank
FROM cand c JOIN up USING (key, emoji)
ORDER BY c.idx, rank;
