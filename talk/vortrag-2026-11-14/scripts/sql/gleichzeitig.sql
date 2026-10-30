-- method: Lange Videos der 39 Kanäle, die am 09.09.2024 zwischen 17:00:00 und 17:01:59 Uhr Berliner Zeit erschienen sind, auf die Sekunde (published_at).
-- @rows
SELECT key AS ch, id AS video_id, title, strftime(pub_local, '%H:%M:%S') AS time_local,
       date_diff('second', TIMESTAMP '2024-09-09 17:00:00', pub_local) AS seconds_after_17
FROM v
WHERE NOT short AND pub_local >= TIMESTAMP '2024-09-09 17:00:00' AND pub_local < TIMESTAMP '2024-09-09 17:02:00'
ORDER BY pub_local, key;
-- @values
SELECT count(DISTINCT key) AS channels,
       max(date_diff('second', TIMESTAMP '2024-09-09 17:00:00', pub_local)) - min(date_diff('second', TIMESTAMP '2024-09-09 17:00:00', pub_local)) AS span_seconds,
       count(*) AS n,
       DATE '2024-09-09' AS window_from, DATE '2024-09-09' AS window_to
FROM v
WHERE NOT short AND pub_local >= TIMESTAMP '2024-09-09 17:00:00' AND pub_local < TIMESTAMP '2024-09-09 17:01:00';
