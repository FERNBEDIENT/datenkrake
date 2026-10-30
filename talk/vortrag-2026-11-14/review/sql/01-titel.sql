-- titel: first stored measurement (video_stats, channel_stats) and days until the snapshot day (Berlin date)
SELECT 'video_stats' AS tab, min(observed_at) AS first_utc,
       (min(observed_at)::timestamptz AT TIME ZONE 'Europe/Berlin') AS first_berlin
FROM video_stats
UNION ALL
SELECT 'channel_stats', min(observed_at), (min(observed_at)::timestamptz AT TIME ZONE 'Europe/Berlin') FROM channel_stats
UNION ALL
SELECT 'video_stats, 39 channels', min(s.observed_at), (min(s.observed_at)::timestamptz AT TIME ZONE 'Europe/Berlin')
FROM video_stats s JOIN vv ON vv.id = s.video_id;

-- days from the first Berlin day to the snapshot day and to the talk day
SELECT date_diff('day', DATE '2026-05-25', DATE '2026-10-30') AS days_to_snapshot,
       date_diff('day', DATE '2026-05-25', DATE '2026-11-14') AS days_to_talk;
