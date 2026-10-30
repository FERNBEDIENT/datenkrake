-- method: Anteile im Raum rechnet der Browser aus den Werten je Kanal: Aufrufe = Summe der höchsten gemessenen Aufrufzahl je Video, Kommentare = alle gesammelten Kommentare samt Antworten, beides über die 39 Kiosk-Kanäle; FERNBEDIENT zählt nie als anwesend.
-- @rows
SELECT ch.key AS ch,
       coalesce((SELECT sum(m.views) FROM v JOIN vmax m ON m.video_id = v.id WHERE v.key = ch.key), 0) AS views,
       coalesce((SELECT (a.data->>'totalComments')::BIGINT FROM analysis_comments_channel a WHERE a.channel_id = ch.channel_id), 0) AS comments
FROM ch ORDER BY ch.idx;
-- @values
SELECT (SELECT sum(m.views) FROM vmax m) AS views_total,
       (SELECT sum((a.data->>'totalComments')::BIGINT) FROM analysis_comments_channel a JOIN ch USING (channel_id)) AS comments_total,
       39 AS n;
