-- method: Herz-Quote = Kommentare mit Herz vom Creator geteilt durch die gesammelten Kommentare des Kanals. heart_share_others (neu, die bessere Zahl) teilt nur durch die Kommentare anderer, also ohne die Antworten des Kanal-Accounts selbst (analysis_comments_channel: totalComments − creatorReplies); heart_share (alt) teilt durch alle Kommentare samt eigenen Antworten. Ob ein Creator auch eigene Antworten herzt, steht nicht in den offenen Daten. Kanäle ab 200 Kommentaren. Bei sehr großen Kommentarspalten ist eine hohe Quote kaum zu schaffen.
-- @rows
SELECT ch.key AS ch, (a.data->>'totalComments')::BIGINT AS comments, (a.data->>'heartedCount')::BIGINT AS hearts,
       (a.data->>'heartedCount')::DOUBLE / (a.data->>'totalComments')::DOUBLE AS heart_share,
       (a.data->>'creatorReplies')::BIGINT AS creator_replies,
       (a.data->>'totalComments')::BIGINT - (a.data->>'creatorReplies')::BIGINT AS comments_others,
       (a.data->>'heartedCount')::DOUBLE / ((a.data->>'totalComments')::BIGINT - (a.data->>'creatorReplies')::BIGINT) AS heart_share_others
FROM analysis_comments_channel a JOIN ch USING (channel_id)
WHERE (a.data->>'totalComments')::BIGINT >= 200
ORDER BY heart_share DESC, ch;
-- @values
SELECT count(*) FILTER (WHERE (a.data->>'totalComments')::BIGINT >= 200) AS n,
       sum((a.data->>'heartedCount')::BIGINT) AS hearts_total,
       sum((a.data->>'heartedCount')::BIGINT) / sum((a.data->>'totalComments')::BIGINT) AS heart_share_scene,
       sum((a.data->>'heartedCount')::BIGINT) / sum((a.data->>'totalComments')::BIGINT - (a.data->>'creatorReplies')::BIGINT) AS heart_share_others_scene,
       (SELECT ch.key FROM analysis_comments_channel a2 JOIN ch USING (channel_id) WHERE (a2.data->>'totalComments')::BIGINT >= 200
         ORDER BY (a2.data->>'heartedCount')::DOUBLE / ((a2.data->>'totalComments')::BIGINT - (a2.data->>'creatorReplies')::BIGINT) DESC, ch.key LIMIT 1) AS top_others_ch,
       200 AS min_comments
FROM analysis_comments_channel a JOIN ch USING (channel_id);
