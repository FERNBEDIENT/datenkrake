-- method: Herz-Quote = Kommentare mit Herz vom Creator geteilt durch alle gesammelten Kommentare des Kanals (samt Antworten, analysis_comments_channel), Kanäle ab 200 Kommentaren. Bei sehr großen Kommentarspalten ist eine hohe Quote kaum zu schaffen.
-- @rows
SELECT ch.key AS ch, (a.data->>'totalComments')::BIGINT AS comments, (a.data->>'heartedCount')::BIGINT AS hearts,
       (a.data->>'heartedCount')::DOUBLE / (a.data->>'totalComments')::DOUBLE AS heart_share,
       (a.data->>'creatorReplies')::BIGINT AS creator_replies
FROM analysis_comments_channel a JOIN ch USING (channel_id)
WHERE (a.data->>'totalComments')::BIGINT >= 200
ORDER BY heart_share DESC, ch;
-- @values
SELECT count(*) FILTER (WHERE (a.data->>'totalComments')::BIGINT >= 200) AS n,
       sum((a.data->>'heartedCount')::BIGINT) AS hearts_total,
       200 AS min_comments
FROM analysis_comments_channel a JOIN ch USING (channel_id);
