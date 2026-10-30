-- method: Kommentare, die ein Kanal-Account der 39 Kanäle unter Videos eines anderen der 39 Kanäle geschrieben hat (eigener Kanal ausgeschlossen), aus der privaten Kommentartabelle als Summe je Paar (Prod-Aggregat, ohne Texte, keine Privatpersonen). Der Browser zählt, bei wie vielen anderen Anwesenden ein Creator kommentiert hat. Offen verfügbar ist nur die Zahl der Kommentierenden je Kanal.
-- @rows commenters
SELECT ch.key AS ch, (a.data->>'uniqueCommenters')::BIGINT AS commenters
FROM analysis_comments_channel a JOIN ch USING (channel_id) ORDER BY ch.idx;
-- @values
SELECT count(*) AS n FROM ch;
