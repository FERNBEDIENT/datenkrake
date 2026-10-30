-- method: Transkripte = Videos der 39 Kanäle mit ausgewerteten Untertiteln (analysis_video, meist automatische Untertitel); Wörter = Wortzahl dieser Auswertung; Bibel = Lutherbibel 1912 (gemeinfrei, eBible.org deu1912, 66 Bücher ohne Apokryphen) mit 696.962 Wörtern, gezählt mit derselben Wortregel wie die Transkripte (scripts/bibel_woerter.py).
-- @values
SELECT count(*) AS transcripts,
       sum((a.data->>'tokenCount')::BIGINT) AS words,
       sum((a.data->>'durationSeconds')::DOUBLE) / 3600.0 AS hours,
       696962 AS bible_words,
       sum((a.data->>'tokenCount')::BIGINT) / 696962.0 AS bibles,
       count(*) AS n
FROM analysis_video a JOIN v ON v.id = a.video_id;
