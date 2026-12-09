-- SmartHütte (UCkiS_mf8Y6YkkVThPIn8uDQ): busiest day, time span, length; Berlin hour profile.
SET TimeZone = 'UTC';
SELECT published_at::DATE AS d, count(*) AS n, min(published_at) AS first_at, max(published_at) AS last_at,
       date_diff('second', min(published_at), max(published_at)) AS span_s, round(median(duration_s) / 3600.0, 2) AS median_hours
FROM videos WHERE channel_id = 'UCkiS_mf8Y6YkkVThPIn8uDQ' GROUP BY 1 ORDER BY n DESC LIMIT 3;
SELECT hour(timezone('Europe/Berlin', published_at::TIMESTAMPTZ)) AS h_berlin, count(*) AS n FROM videos
WHERE channel_id = 'UCkiS_mf8Y6YkkVThPIn8uDQ' GROUP BY 1 ORDER BY 2 DESC;
-- Most long-form (not is_short) uploads by one channel on one UTC day, corpus-wide
SELECT c.title, v.published_at::DATE AS d, count(*) AS n FROM videos v JOIN channels c ON c.id = v.channel_id
WHERE NOT v.is_short GROUP BY 1, 2 ORDER BY n DESC LIMIT 3;
