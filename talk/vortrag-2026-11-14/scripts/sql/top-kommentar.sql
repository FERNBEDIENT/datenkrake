-- method: Rangliste aller gesammelten Kommentare unter Videos der 39 Kanäle nach Likes (private Kommentartabelle, Prod-Aggregat): Text, Likes, Videotitel und Kanal, ohne Verfasser. Offen verfügbar ist nur die Grundgesamtheit.
-- @values
SELECT sum((a.data->>'totalComments')::BIGINT) AS n,
       sum((a.data->>'totalLikes')::BIGINT) AS comment_likes_total
FROM analysis_comments_channel a JOIN ch USING (channel_id);
