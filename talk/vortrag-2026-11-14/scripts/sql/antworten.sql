-- method: Antworten des Kanal-Accounts unter eigenen Videos (analysis_comments_channel.creatorReplies), Kanäle ab 200 Kommentaren. replies_per_100 (alt) = je 100 gesammelte Kommentare der obersten Ebene (totalComments − fetchedReplies), über 100 heißt: mehr Antworten als neue Kommentare. replies_per_100_others (neu) = je 100 Kommentare anderer, also alle gesammelten Kommentare samt Antworten anderer, ohne die eigenen Antworten (totalComments − creatorReplies); share_of_others ist dieselbe Zahl als Anteil.
-- @rows
SELECT ch.key AS ch, (a.data->>'totalComments')::BIGINT AS comments,
       (a.data->>'totalComments')::BIGINT - (a.data->>'fetchedReplies')::BIGINT AS top_level,
       (a.data->>'creatorReplies')::BIGINT AS creator_replies,
       100.0 * (a.data->>'creatorReplies')::BIGINT / ((a.data->>'totalComments')::BIGINT - (a.data->>'fetchedReplies')::BIGINT) AS replies_per_100,
       (a.data->>'totalComments')::BIGINT - (a.data->>'creatorReplies')::BIGINT AS comments_others,
       100.0 * (a.data->>'creatorReplies')::BIGINT / ((a.data->>'totalComments')::BIGINT - (a.data->>'creatorReplies')::BIGINT) AS replies_per_100_others,
       (a.data->>'creatorReplies')::DOUBLE / ((a.data->>'totalComments')::BIGINT - (a.data->>'creatorReplies')::BIGINT) AS share_of_others
FROM analysis_comments_channel a JOIN ch USING (channel_id)
WHERE (a.data->>'totalComments')::BIGINT >= 200
ORDER BY replies_per_100 DESC, ch;
-- @values
SELECT count(*) FILTER (WHERE (a.data->>'totalComments')::BIGINT >= 200) AS n,
       count(*) FILTER (WHERE (a.data->>'totalComments')::BIGINT >= 200
                          AND (a.data->>'creatorReplies')::BIGINT > (a.data->>'totalComments')::BIGINT - (a.data->>'fetchedReplies')::BIGINT) AS channels_over_100,
       count(*) FILTER (WHERE (a.data->>'totalComments')::BIGINT >= 200
                          AND (a.data->>'creatorReplies')::BIGINT > (a.data->>'totalComments')::BIGINT - (a.data->>'creatorReplies')::BIGINT) AS channels_over_100_others,
       200 AS min_comments
FROM analysis_comments_channel a JOIN ch USING (channel_id);
