-- @rows matrix
SELECT author_channel_key AS author, target_channel_key AS target, comments::BIGINT AS comments
FROM prod_besuch
WHERE author_channel_key IN (SELECT key FROM ch) AND target_channel_key IN (SELECT key FROM ch)
  AND author_channel_key <> target_channel_key
ORDER BY comments::BIGINT DESC, author, target;
