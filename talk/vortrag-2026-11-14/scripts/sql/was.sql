-- method: 39 Kiosk-Kanäle. Abos: Summe der angezeigten Abozahlen am letzten Messtag (nicht bereinigt, dieselbe Person zählt mehrfach, von YouTube gerundet). Videos: alle Videos der Videolisten. Aufrufe: Summe der höchsten gemessenen Aufrufzahl je Video (ältere Videos zuletzt im Sommer gemessen, also eher zu niedrig). Kommentare: alle gesammelten Kommentare samt Antworten. Stunden: Summe der Videolängen (Shorts meist ohne Länge).
-- @values
WITH subs AS (SELECT key, arg_max(subs, day) AS subs FROM subs_day GROUP BY 1)
SELECT (SELECT count(*) FROM ch) AS channels,
       (SELECT sum(subs) FROM subs) AS subs,
       (SELECT count(*) FROM v) AS videos,
       (SELECT count(*) FROM v WHERE short) AS shorts,
       (SELECT count(*) FROM v WHERE NOT short) AS long,
       (SELECT sum(m.views) FROM vmax m) AS views,
       (SELECT sum((a.data->>'totalComments')::BIGINT) FROM analysis_comments_channel a JOIN ch USING (channel_id)) AS comments,
       (SELECT sum(duration_s) / 3600.0 FROM v) AS hours,
       (SELECT count(*) FROM analysis_video a JOIN v ON v.id = a.video_id) AS transcripts,
       39 AS n,
       (SELECT min(pub_local)::DATE FROM v) AS window_from,
       berlin((SELECT ts FROM snap))::DATE AS window_to;
