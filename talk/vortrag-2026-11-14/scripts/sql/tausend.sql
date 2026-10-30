-- method: Lange Videos, veröffentlicht ab 08.06.2026 (Premieren mitgezählt, Livestreams über einer Stunde nicht): Minuten vom Upload bis zum 1.000. Aufruf, linear zwischen den zwei Messungen davor und danach (höchstens 30 Minuten auseinander), erste Messung höchstens 60 Minuten nach dem Upload; Messungen unter 90 % des bisherigen Höchstwerts verworfen, Uploads rund um den Messausfall im August weggelassen. Median je Kanal; die Folie nennt nur Kanäle mit mindestens 8 solchen Videos. Vor und nach dem 24.08.2026 getrennt geprüft.
CREATE TEMP TABLE _s AS
SELECT s.video_id, v.key, v.published_at, epoch(s.observed_at - v.published_at) / 60.0 AS age_min, s.views::DOUBLE AS y
FROM v JOIN video_stats s ON s.video_id = v.id
WHERE v.published_at >= TIMESTAMP '2026-06-08' AND s.views > 0 AND NOT v.short
  AND NOT (v.live AND coalesce(v.duration_s, 0) >= 3600)
  -- collector blackout 07.08. 00:00 – 15.08. 14:00 UTC: drop uploads that were young during it
  AND NOT (v.published_at < TIMESTAMP '2026-08-15 14:00' AND v.published_at + INTERVAL 3 DAY > TIMESTAMP '2026-08-07');
CREATE TEMP TABLE _k AS
SELECT * EXCLUDE (runmax), lag(age_min) OVER w AS a0, lag(y) OVER w AS y0, row_number() OVER w AS rn
FROM (SELECT *, max(y) OVER (PARTITION BY video_id ORDER BY age_min ROWS UNBOUNDED PRECEDING) AS runmax FROM _s)
WHERE y >= 0.9 * runmax AND age_min >= 0
WINDOW w AS (PARTITION BY video_id ORDER BY age_min);
CREATE TEMP TABLE _t AS
WITH first AS (SELECT video_id FROM _k WHERE rn = 1 AND age_min <= 60 AND y < 1000),
cr AS (SELECT video_id, arg_min({age_min: age_min, y: y, a0: a0, y0: y0, rn: rn}, age_min) AS c FROM _k WHERE y >= 1000 GROUP BY 1)
SELECT k.video_id, any_value(k.key) AS key, any_value(k.published_at) AS published_at,
       any_value(cr.c.a0) + (1000 - any_value(cr.c.y0)) * (any_value(cr.c.age_min) - any_value(cr.c.a0)) / (any_value(cr.c.y) - any_value(cr.c.y0)) AS t_min
FROM _k k JOIN first USING (video_id) JOIN cr USING (video_id)
WHERE cr.c.rn > 1 AND cr.c.age_min - cr.c.a0 <= 30
GROUP BY 1;
-- @rows
SELECT key AS ch, count(*) AS n, median(t_min) AS median_min,
       count(*) FILTER (WHERE published_at < TIMESTAMP '2026-08-24') AS n_before_0824,
       median(t_min) FILTER (WHERE published_at < TIMESTAMP '2026-08-24') AS median_min_before_0824,
       count(*) FILTER (WHERE published_at >= TIMESTAMP '2026-08-24') AS n_after_0824,
       median(t_min) FILTER (WHERE published_at >= TIMESTAMP '2026-08-24') AS median_min_after_0824
FROM _t GROUP BY 1 HAVING count(*) >= 8 ORDER BY median_min, ch;
-- @rows rows_small
SELECT key AS ch, count(*) AS n, median(t_min) AS median_min
FROM _t GROUP BY 1 HAVING count(*) < 8 ORDER BY median_min, ch;
-- @values
SELECT count(*) AS n, 8 AS min_videos_per_channel,
       (SELECT key FROM _t GROUP BY key HAVING count(*) >= 8 ORDER BY median(t_min), key LIMIT 1) AS fastest,
       (SELECT median(t_min) FROM _t GROUP BY key HAVING count(*) >= 8 ORDER BY median(t_min), key LIMIT 1) AS fastest_median_min,
       (SELECT key FROM _t GROUP BY key HAVING count(*) >= 8 ORDER BY median(t_min) DESC, key LIMIT 1) AS slowest,
       (SELECT median(t_min) FROM _t GROUP BY key HAVING count(*) >= 8 ORDER BY median(t_min) DESC, key LIMIT 1) AS slowest_median_min,
       DATE '2026-06-08' AS window_from, berlin((SELECT ts FROM snap))::DATE AS window_to
FROM _t;
