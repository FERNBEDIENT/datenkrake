-- method: Messwerte = Zeilen in video_stats und channel_stats der 39 Kanäle seit dem ersten Messwert; Transkripte = Videos mit ausgewerteten Untertiteln (analysis_video), Wörter = Wortzahl dieser Auswertung; „von der ersten Minute an“ = Videos, die nach dem Start der Erfassung erschienen sind und deren erste Messung höchstens zehn Minuten nach der Veröffentlichung lag. Die Live-Rate ist der Schnitt der letzten sieben Tage vor dem Snapshot.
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
), fresh AS (
  SELECT count(*) AS from_first_minutes FROM (
    SELECT v.id, v.published_at, min(s.observed_at) AS fo
    FROM v JOIN video_stats s ON s.video_id = v.id
    WHERE v.published_at >= (SELECT t0 FROM r)
    GROUP BY 1, 2)
  WHERE fo <= published_at + INTERVAL 10 MINUTE
)
SELECT video_rows + channel_rows AS measurements, video_rows, channel_rows,
       epoch((SELECT ts FROM snap) - t0) / (video_rows + channel_rows) AS seconds_per_measurement,
       recent.rows7 / (7 * 24 * 3600.0) AS measurements_per_second_recent,
       (SELECT count(*) FROM analysis_video a JOIN v ON v.id = a.video_id) AS transcripts,
       (SELECT sum((a.data->>'tokenCount')::BIGINT) FROM analysis_video a JOIN v ON v.id = a.video_id) AS words,
       fresh.from_first_minutes,
       video_rows + channel_rows AS n,
       berlin(t0)::DATE AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to
FROM r, recent, fresh;
