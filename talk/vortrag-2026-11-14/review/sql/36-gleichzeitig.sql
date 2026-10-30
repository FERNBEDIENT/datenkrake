-- gleichzeitig: 9 Sept 2024, long videos of the 39 channels around 17:00 Berlin; 10 channels within 44 s, how many in the room
SELECT key, id, strftime(pub_berlin, '%H:%M:%S') AS time_berlin, strftime(published_at, '%H:%M:%S') AS time_utc,
       is_short, was_livestream, title
FROM vv
WHERE pub_berlin >= TIMESTAMP '2024-09-09 16:55:00' AND pub_berlin < TIMESTAMP '2024-09-09 17:10:00'
ORDER BY pub_berlin;

-- the whole day: any other "Community Vorstellung/Showcase" uploads of the 39 channels that day or the next
SELECT key, strftime(pub_berlin, '%Y-%m-%d %H:%M:%S') AS t_berlin, is_short, title
FROM vv
WHERE pub_berlin::date BETWEEN DATE '2024-09-08' AND DATE '2024-09-10'
  AND regexp_matches(title, '(?i)(showcase|vorstellung|stellt sich|stellen sich|kanäle|youtuber)')
ORDER BY pub_berlin;

-- tightest burst in the corpus: most distinct channels within any 60-second window (long videos), to check the slide picks the record
WITH s AS (
  SELECT key, published_at FROM vv WHERE NOT is_short
), w AS (
  SELECT a.published_at AS t0, count(DISTINCT b.key) AS channels,
         date_diff('second', min(b.published_at), max(b.published_at)) AS span_s
  FROM s a JOIN s b ON b.published_at BETWEEN a.published_at AND a.published_at + INTERVAL 60 SECOND
  GROUP BY 1
)
SELECT t0, channels, span_s FROM w ORDER BY channels DESC, span_s LIMIT 5;

-- in-room count among the 10 channels inside the 44-second span (default attendees)
WITH x AS (
  SELECT key, pub_berlin FROM vv
  WHERE NOT is_short AND pub_berlin >= TIMESTAMP '2024-09-09 17:00:00' AND pub_berlin < TIMESTAMP '2024-09-09 17:02:00'
), f AS (SELECT min(pub_berlin) AS t0 FROM x)
SELECT count(*) FILTER (WHERE pub_berlin <= t0 + INTERVAL 44 SECOND) AS within_44s,
       count(*) FILTER (WHERE pub_berlin <= t0 + INTERVAL 44 SECOND AND key IN
         ('jan_poertner','smart_home_more','alex_kly','spiel_und_zeug','simon42','smartrev','smartzeug',
          't_flow','smarterkram','smarthome_yourself','tristan','verdrahtet','flotomation','haus_automation','richard_polzer')) AS in_room,
       count(*) AS n_window,
       date_diff('second', min(pub_berlin), max(pub_berlin) FILTER (WHERE pub_berlin <= t0 + INTERVAL 44 SECOND)) AS span_s
FROM x, f;
