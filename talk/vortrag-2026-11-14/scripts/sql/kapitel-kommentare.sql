-- method: Kommentar-Auswertung je Kanal (analysis_comments_channel) über die 39 Kanäle summiert: alle gesammelten Kommentare samt Antworten (bis zu 500 Kommentare der obersten Ebene je Video und ihre Antworten); Antworten = alle gesammelten Antworten, davon vom Creator selbst = Antworten des Kanal-Accounts unter eigenen Videos. Je Kanal in rows, damit der Browser die Anwesenden summieren kann.
-- @values
SELECT sum((a.data->>'totalComments')::BIGINT) AS comments,
       sum((a.data->>'fetchedReplies')::BIGINT) AS replies,
       sum((a.data->>'creatorReplies')::BIGINT) AS creator_replies,
       sum((a.data->>'heartedCount')::BIGINT) AS hearts,
       sum((a.data->>'totalComments')::BIGINT) - sum((a.data->>'fetchedReplies')::BIGINT) AS top_level,
       sum((a.data->>'creatorReplies')::BIGINT) / sum((a.data->>'totalComments')::BIGINT) AS creator_share,
       count(*) AS n,
       berlin(max(a.generated_at))::DATE AS generated
FROM analysis_comments_channel a JOIN ch USING (channel_id);
-- @rows
-- per channel, so the browser can sum the creators in the room
SELECT ch.key AS ch, (a.data->>'totalComments')::BIGINT AS comments,
       (a.data->>'fetchedReplies')::BIGINT AS replies,
       (a.data->>'creatorReplies')::BIGINT AS creator_replies,
       (a.data->>'heartedCount')::BIGINT AS hearts
FROM analysis_comments_channel a JOIN ch USING (channel_id) ORDER BY ch.idx;
