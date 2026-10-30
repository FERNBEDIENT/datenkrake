-- wie: measurements (video_stats + channel_stats rows of the 39), seconds per measurement, recent rate, transcripts, words, videos tracked from the first minutes
WITH m AS (
  SELECT (SELECT count(*) FROM video_stats s JOIN vv ON vv.id = s.video_id) AS video_rows,
         (SELECT count(*) FROM channel_stats s JOIN vch USING (channel_id)) AS channel_rows,
         (SELECT min(observed_at) FROM video_stats) AS t0,
         TIMESTAMP '2026-10-30 03:09:50' AS t1)
SELECT video_rows, channel_rows, video_rows + channel_rows AS measurements,
       round(date_diff('second', t0, t1) / (video_rows + channel_rows)::double, 4) AS sec_per_measurement,
       round((video_rows + channel_rows) / date_diff('second', t0, t1)::double * 60, 1) AS per_minute_overall
FROM m;

-- last seven days before the snapshot
WITH r AS (
  SELECT (SELECT count(*) FROM video_stats s JOIN vv ON vv.id = s.video_id WHERE s.observed_at >= TIMESTAMP '2026-10-23 03:09:50')
       + (SELECT count(*) FROM channel_stats s JOIN vch USING (channel_id) WHERE s.observed_at >= TIMESTAMP '2026-10-23 03:09:50') AS n)
SELECT n, round(n / (7 * 86400.0), 4) AS per_second_7d, round(60 * n / (7 * 86400.0), 1) AS per_minute_7d,
       round(7 * 86400.0 / n, 2) AS seconds_per_measurement_7d FROM r;

-- per month: rows and rows per minute (is "im Schnitt alle 3,4 s" stable?)
SELECT date_trunc('month', observed_at) AS month, count(*) AS n_rows,
       round(count(*) / (date_diff('second', min(observed_at), max(observed_at)) / 60.0), 1) AS per_minute
FROM (SELECT s.observed_at FROM video_stats s JOIN vv ON vv.id = s.video_id
      UNION ALL SELECT s.observed_at FROM channel_stats s JOIN vch USING (channel_id))
GROUP BY 1 ORDER BY 1;

-- transcripts: transcripts table vs analysis_video; words = tokenCount
SELECT count(*) FILTER (WHERE NOT coalesce(t.no_transcript, false)) AS with_transcript, count(*) AS n_rows
FROM transcripts t JOIN vv ON vv.id = t.video_id;
SELECT count(*) AS analysis_video_rows, sum((a.data->>'tokenCount')::bigint) AS tokens
FROM analysis_video a JOIN vv ON vv.id = a.video_id;

-- words from the raw caption segments (rough cross-check, whitespace split)
SELECT sum(len(string_split(trim(ts.text), ' '))) AS words_from_segments, count(DISTINCT ts.video_id) AS videos
FROM transcript_segments ts JOIN vv ON vv.id = ts.video_id;

-- tracked from the first minutes: published after tracking start, first poll within 1 or 10 minutes after publication
WITH f AS (SELECT video_id, min(observed_at) AS first_obs FROM video_stats GROUP BY video_id)
SELECT count(*) FILTER (WHERE date_diff('second', vv.published_at, f.first_obs) <= 60) AS within_1_min,
       count(*) FILTER (WHERE date_diff('second', vv.published_at, f.first_obs) <= 600) AS within_10_min,
       count(*) FILTER (WHERE date_diff('second', vv.published_at, f.first_obs) BETWEEN 0 AND 600) AS within_0_to_10_min,
       count(*) FILTER (WHERE date_diff('second', vv.published_at, f.first_obs) <= 600 AND vv.was_livestream) AS within_10_live_or_premiere,
       count(*) FILTER (WHERE date_diff('second', vv.published_at, f.first_obs) < 0) AS polled_before_publish,
       count(*) AS published_since_start
FROM vv JOIN f ON f.video_id = vv.id WHERE vv.published_at >= TIMESTAMP '2026-05-25 20:06:11';
