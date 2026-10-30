-- method: Wie im Kiosk („Sprech-Signatur“): je Video Wörter (Buchstabenfolgen, Bindestrich-Wörter zählen einfach) geteilt durch die gesprochene Spanne vom Beginn des ersten bis zum Ende des letzten Untertitels; Videos mit mindestens 50 Wörtern, 30 Sekunden und 40 bis 400 Wörtern pro Minute; je Kanal der Mittelwert über alle Videos mit Transkript (Shorts und Livestreams eingeschlossen). Meist automatische Untertitel.
CREATE TEMP TABLE _pv AS
SELECT v.key, s.video_id,
       sum(len(regexp_extract_all(coalesce(s.text, ''), '[A-Za-zÄÖÜäöüß]+(?:[''’-][A-Za-zÄÖÜäöüß]+)*'))) AS words,
       max(s.start_s + s.duration_s) - min(s.start_s) AS span_s
FROM transcript_segments s JOIN v ON v.id = s.video_id
GROUP BY 1, 2;
CREATE TEMP TABLE _ok AS
SELECT key, video_id, words / (span_s / 60.0) AS wpm
FROM _pv WHERE words >= 50 AND span_s >= 30 AND words / (span_s / 60.0) BETWEEN 40 AND 400;
-- @rows
SELECT key AS ch, avg(wpm) AS wpm, count(*) AS videos FROM _ok GROUP BY 1 ORDER BY wpm DESC, ch;
-- @values
WITH c AS (SELECT key, avg(wpm) AS wpm FROM _ok GROUP BY 1)
SELECT (SELECT median(wpm) FROM c) AS median_channels,
       (SELECT key FROM c ORDER BY wpm DESC, key LIMIT 1) AS fastest,
       (SELECT wpm FROM c ORDER BY wpm DESC, key LIMIT 1) AS fastest_wpm,
       (SELECT key FROM c ORDER BY wpm, key LIMIT 1) AS slowest,
       (SELECT wpm FROM c ORDER BY wpm, key LIMIT 1) AS slowest_wpm,
       (SELECT wpm FROM c WHERE key = 'jan_poertner') AS jan_poertner_wpm,
       (SELECT wpm FROM c WHERE key = 'jan_poertner') * 0.75 AS jan_poertner_075,
       (SELECT wpm FROM c WHERE key = 'smartrev') AS smartrev_wpm,
       (SELECT count(*) FROM c WHERE wpm < (SELECT wpm * 0.75 FROM c WHERE key = 'jan_poertner')) AS channels_slower_than_jan_poertner_075,
       (SELECT count(*) FROM _ok) AS n;
