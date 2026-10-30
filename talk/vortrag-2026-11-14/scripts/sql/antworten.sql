-- method: Antworten des Kanal-Accounts unter eigenen Videos je 100 gesammelte Kommentare der obersten Ebene (analysis_comments_channel: creatorReplies / (totalComments − fetchedReplies) × 100), Kanäle ab 200 Kommentaren. Über 100 heißt: der Creator antwortet öfter, als oben kommentiert wird.
-- @rows
SELECT ch.key AS ch, (a.data->>'totalComments')::BIGINT AS comments,
       (a.data->>'totalComments')::BIGINT - (a.data->>'fetchedReplies')::BIGINT AS top_level,
       (a.data->>'creatorReplies')::BIGINT AS creator_replies,
       100.0 * (a.data->>'creatorReplies')::BIGINT / ((a.data->>'totalComments')::BIGINT - (a.data->>'fetchedReplies')::BIGINT) AS replies_per_100
FROM analysis_comments_channel a JOIN ch USING (channel_id)
WHERE (a.data->>'totalComments')::BIGINT >= 200
ORDER BY replies_per_100 DESC, ch;
-- @values
SELECT count(*) FILTER (WHERE (a.data->>'totalComments')::BIGINT >= 200) AS n,
       count(*) FILTER (WHERE (a.data->>'totalComments')::BIGINT >= 200
                          AND (a.data->>'creatorReplies')::BIGINT > (a.data->>'totalComments')::BIGINT - (a.data->>'fetchedReplies')::BIGINT) AS channels_over_100,
       200 AS min_comments
FROM analysis_comments_channel a JOIN ch USING (channel_id);
