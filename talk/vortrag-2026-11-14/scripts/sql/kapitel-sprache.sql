-- method: Transkripte = Videos der 39 Kanäle mit ausgewerteten Untertiteln (analysis_video, meist automatische Untertitel); Wörter = Wortzahl dieser Auswertung; „Krieg und Frieden“ mit der oft zitierten Wortzahl von 587.287 Wörtern (englische Übersetzung, die deutsche ist ähnlich lang).
-- @values
SELECT count(*) AS transcripts,
       sum((a.data->>'tokenCount')::BIGINT) AS words,
       sum((a.data->>'durationSeconds')::DOUBLE) / 3600.0 AS hours,
       587287 AS book_words,
       sum((a.data->>'tokenCount')::BIGINT) / 587287.0 AS books,
       count(*) AS n
FROM analysis_video a JOIN v ON v.id = a.video_id;
