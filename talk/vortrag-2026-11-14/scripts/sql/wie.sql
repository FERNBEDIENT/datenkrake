-- method: Messwerte = Zeilen in video_stats und channel_stats der 39 Kanäle seit dem ersten Messwert. Tempo zweimal, je als Sekunden pro Messwert und Messwerte pro Minute: im Schnitt seit dem Start (seconds_per_measurement, per_minute_since_start) und in den sieben Tagen vor dem Snapshot (…_last_week). Transkripte = Videos mit ausgewerteten Untertiteln (analysis_video), Wörter = Wortzahl dieser Auswertung. Videos, die nach dem Start der Erfassung erschienen sind: erste Messung höchstens zehn Minuten nach der Veröffentlichung (from_first_ten_minutes, früher from_first_minutes) bzw. höchstens eine Minute danach (from_first_minute), davon schon vor der Veröffentlichung abgefragt (geplante Premieren und Streams).
-- @values
WITH r AS (
  SELECT (SELECT count(*) FROM video_stats s JOIN v ON v.id = s.video_id) AS video_rows,
         (SELECT count(*) FROM channel_stats c JOIN ch USING (channel_id)) AS channel_rows,
         (SELECT min(observed_at) FROM channel_stats) AS t0
), recent AS (
  SELECT (SELECT count(*) FROM video_stats s JOIN v ON v.id = s.video_id
           WHERE s.observed_at > (SELECT ts FROM snap) - INTERVAL 7 DAY)
       + (SELECT count(*) FROM channel_stats c JOIN ch USING (channel_id)
           WHERE c.observed_at > (SELECT ts FROM snap) - INTERVAL 7 DAY) AS rows7
), first_obs AS (
  SELECT v.id, v.published_at, min(s.observed_at) AS fo
  FROM v JOIN video_stats s ON s.video_id = v.id
  WHERE v.published_at >= (SELECT t0 FROM r)
  GROUP BY 1, 2
), fresh AS (
  SELECT count(*) FILTER (WHERE fo <= published_at + INTERVAL 10 MINUTE) AS ten,
         count(*) FILTER (WHERE fo <= published_at + INTERVAL 1 MINUTE) AS one,
         count(*) FILTER (WHERE fo <= published_at) AS before_publication,
         count(*) AS published_since_start
  FROM first_obs
)
SELECT video_rows + channel_rows AS measurements, video_rows, channel_rows,
       epoch((SELECT ts FROM snap) - t0) / (video_rows + channel_rows) AS seconds_per_measurement,
       (video_rows + channel_rows) / (epoch((SELECT ts FROM snap) - t0) / 60.0) AS per_minute_since_start,
       recent.rows7 / (7 * 24 * 3600.0) AS measurements_per_second_recent,
       (7 * 24 * 3600.0) / recent.rows7 AS seconds_per_measurement_last_week,
       recent.rows7 / (7 * 24 * 60.0) AS per_minute_last_week,
       (SELECT count(*) FROM analysis_video a JOIN v ON v.id = a.video_id) AS transcripts,
       (SELECT sum((a.data->>'tokenCount')::BIGINT) FROM analysis_video a JOIN v ON v.id = a.video_id) AS words,
       fresh.ten AS from_first_minutes,
       fresh.ten AS from_first_ten_minutes,
       fresh.one AS from_first_minute,
       fresh.before_publication AS from_before_publication,
       fresh.published_since_start,
       video_rows + channel_rows AS n,
       berlin(t0)::DATE AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to
FROM r, recent, fresh;
